use super::{format_api_error, provider_label_from_url, with_retry_after};
use crate::llm::provider::{
    LlmProvider, LlmRequest, LlmResponse, StreamFormat, TokenUsage, UsageAccumulator,
};
use crate::llm::stream::{
    build_default_http_client, default_stream_timeouts, format_transport_error, StreamTimeouts,
};
use crate::llm::types::OpenAiCacheConfig;
use async_trait::async_trait;
use reqwest::Client;
use serde_json::Value;

/// OpenAI-compatible provider.
///
/// `use_responses_api = true`  → OpenAI Responses API  (`/v1/responses`)
/// `use_responses_api = false` → Chat Completions API  (`/v1/chat/completions`)
///                               Used for OpenAI-compatible providers such as DeepSeek.
pub struct OpenAiCompatibleProvider {
    id: &'static str,
    display_name: &'static str,
    /// Owned so tests can point it at a local wiremock server.
    base_url: String,
    test_model: &'static str,
    use_responses_api: bool,
}

pub fn openai() -> OpenAiCompatibleProvider {
    OpenAiCompatibleProvider {
        id: "openai",
        display_name: "OpenAI",
        base_url: "https://api.openai.com/v1".to_string(),
        test_model: "gpt-6-luna",
        use_responses_api: true,
    }
}

pub fn deepseek() -> OpenAiCompatibleProvider {
    OpenAiCompatibleProvider {
        id: "deepseek",
        display_name: "DeepSeek",
        base_url: "https://api.deepseek.com".to_string(),
        test_model: "deepseek-flash",
        use_responses_api: false,
    }
}

pub fn custom_endpoint(base_url: String) -> OpenAiCompatibleProvider {
    OpenAiCompatibleProvider {
        id: "custom",
        display_name: "Custom",
        base_url,
        test_model: "",
        use_responses_api: false,
    }
}

/// `input` field for the Responses API. Plain string when there is no image —
/// byte for byte what every existing pipeline sent before OCR (#220) — a
/// one-message array with image blocks before the text block otherwise.
fn responses_api_input(req: &LlmRequest<'_>) -> Value {
    if req.structured.images.is_empty() {
        return Value::String(req.structured.user.clone());
    }
    let mut content: Vec<Value> = req
        .structured
        .images_base64()
        .into_iter()
        .map(|(media_type, data)| {
            serde_json::json!({
                "type": "input_image",
                "image_url": format!("data:{media_type};base64,{data}")
            })
        })
        .collect();
    content.push(serde_json::json!({ "type": "input_text", "text": req.structured.user }));
    serde_json::json!([{ "role": "user", "content": content }])
}

/// `content` of the user message for the Chat Completions API (OpenAI,
/// DeepSeek, custom endpoints). Same string-vs-array rule as
/// `responses_api_input`.
fn chat_completions_user_content(req: &LlmRequest<'_>) -> Value {
    if req.structured.images.is_empty() {
        return Value::String(req.structured.user.clone());
    }
    let mut content: Vec<Value> = req
        .structured
        .images_base64()
        .into_iter()
        .map(|(media_type, data)| {
            serde_json::json!({
                "type": "image_url",
                "image_url": { "url": format!("data:{media_type};base64,{data}") }
            })
        })
        .collect();
    content.push(serde_json::json!({ "type": "text", "text": req.structured.user }));
    Value::Array(content)
}

#[cfg(test)]
mod image_payload_tests {
    use super::{chat_completions_user_content, responses_api_input};
    use crate::llm::provider::LlmRequest;
    use crate::llm::types::{ImageAttachment, PromptBlock, StructuredPrompt};

    #[test]
    fn image_precedes_text_in_both_openai_request_formats() {
        let prompt = StructuredPrompt {
            system: vec![PromptBlock {
                text: "stable".into(),
                cacheable: true,
            }],
            user: "read page".into(),
            images: vec![ImageAttachment {
                bytes: vec![1, 2, 3],
                media_type: "image/png".into(),
            }],
        };
        let req = LlmRequest {
            model: "test",
            structured: &prompt,
            api_key: "key",
            json_mode: false,
            json_schema_strict: false,
            provider_options: None,
        };
        let responses = responses_api_input(&req);
        assert_eq!(
            responses[0]["content"][0]["image_url"],
            "data:image/png;base64,AQID"
        );
        assert_eq!(responses[0]["content"][1]["text"], "read page");
        let chat = chat_completions_user_content(&req);
        assert_eq!(chat[0]["image_url"]["url"], "data:image/png;base64,AQID");
        assert_eq!(chat[1]["text"], "read page");
        assert_eq!(prompt.system[0].text, "stable");
    }
}

fn judge_json_schema() -> serde_json::Value {
    serde_json::json!({
        "name": "translation_audit",
        "strict": true,
        "schema": crate::llm::types::audit_json_schema().clone()
    })
}

/// FNV-1a 64-bit hash — deterministic across runs, unlike `DefaultHasher`.
fn stable_fnv1a(s: &str) -> u64 {
    const FNV_PRIME: u64 = 0x00000100000001B3;
    const FNV_OFFSET: u64 = 0xcbf29ce484222325;
    s.as_bytes().iter().fold(FNV_OFFSET, |hash, &byte| {
        (hash ^ byte as u64).wrapping_mul(FNV_PRIME)
    })
}

impl OpenAiCompatibleProvider {
    /// Construct a provider with a custom base URL — used in tests to point
    /// at a local wiremock server without needing `&'static str`.
    #[cfg(test)]
    pub fn new_with_base_url(
        id: &'static str,
        display_name: &'static str,
        base_url: &str,
        test_model: &'static str,
        use_responses_api: bool,
    ) -> Self {
        Self {
            id,
            display_name,
            base_url: base_url.to_string(),
            test_model,
            use_responses_api,
        }
    }

    // ── Chat Completions helpers ──────────────────────────────────────────────

    fn derive_prompt_cache_key(&self, req: &LlmRequest<'_>) -> String {
        let cacheable_text: String = req
            .structured
            .system
            .iter()
            .filter(|b| b.cacheable)
            .map(|b| b.text.as_str())
            .collect::<Vec<_>>()
            .join("\n\n");
        let hash = stable_fnv1a(&format!("{}:{}:{}", self.id, req.model, cacheable_text));
        format!("glossa:{hash:016x}")
    }

    fn openai_cache_config<'a>(&self, req: &'a LlmRequest<'_>) -> Option<&'a OpenAiCacheConfig> {
        if self.id == "openai" {
            req.provider_options.as_ref()?.openai.as_ref()
        } else if self.id == "deepseek" {
            req.provider_options.as_ref()?.deepseek.as_ref()
        } else {
            None
        }
    }

    /// The configured reasoning effort, when it is one the service knows.
    /// OpenAI also takes `none` (reasoning off) and `max`; which levels a model
    /// accepts is resolved by the frontend from the model list.
    fn reasoning_effort<'a>(&self, req: &'a LlmRequest<'_>) -> Option<&'a str> {
        self.openai_cache_config(req)
            .and_then(|cfg| cfg.reasoning_effort.as_deref())
            .filter(|effort| match *effort {
                "none" | "low" | "high" | "max" => true,
                "medium" | "xhigh" => self.id == "openai",
                _ => false,
            })
    }

    /// Schema-constrained direct responses are supported by OpenAI, but not by
    /// all OpenAI-compatible endpoints. DeepSeek and custom profiles retain
    /// ordinary JSON mode and the existing local validation.
    fn supports_json_schema(&self) -> bool {
        self.id == "openai"
    }

    /// Attaches reasoning effort to the request body.
    /// Responses API → `reasoning.effort`; Chat Completions → `reasoning_effort`.
    fn apply_reasoning_effort(&self, req: &LlmRequest<'_>, body: &mut Value) {
        let Some(effort) = self.reasoning_effort(req) else {
            return;
        };
        if self.use_responses_api {
            body["reasoning"] = serde_json::json!({ "effort": effort });
        } else {
            body["reasoning_effort"] = Value::String(effort.to_string());
        }
    }

    /// Attaches `temperature` to the request body, but only when no reasoning
    /// is requested — OpenAI rejects the parameter while reasoning, and
    /// DeepSeek-v4 thinking mode silently ignores it.
    fn apply_temperature(&self, req: &LlmRequest<'_>, body: &mut Value) {
        if self
            .reasoning_effort(req)
            .is_some_and(|effort| effort != "none")
        {
            return;
        }
        if let Some(temperature) = self
            .openai_cache_config(req)
            .and_then(|cfg| cfg.temperature)
        {
            body["temperature"] = serde_json::json!(temperature.clamp(0.0, 2.0));
        }
    }

    /// Without a limit DeepSeek stops at 8K tokens when it does not reason.
    fn apply_output_limit(&self, req: &LlmRequest<'_>, body: &mut Value) {
        if self.id != "deepseek" {
            return;
        }
        if let Some(limit) = self
            .openai_cache_config(req)
            .and_then(|cfg| cfg.max_output_tokens)
        {
            body["max_tokens"] = serde_json::json!(limit);
        }
    }

    /// Attaches `prompt_cache_key` (and optionally `prompt_cache_retention`) to
    /// a request body. Applies to both Chat Completions and Responses API paths.
    fn apply_cache_fields(&self, req: &LlmRequest<'_>, body: &mut Value) {
        let cfg = self.openai_cache_config(req);
        let cache_key = cfg
            .and_then(|value| value.prompt_cache_key.as_ref())
            .filter(|value| !value.trim().is_empty())
            .cloned()
            .unwrap_or_else(|| self.derive_prompt_cache_key(req));
        body["prompt_cache_key"] = Value::String(cache_key);

        if self.id == "openai" {
            if let Some(retention) = cfg
                .and_then(|value| value.prompt_cache_retention.as_ref())
                .filter(|value| matches!(value.as_str(), "in_memory" | "24h"))
            {
                body["prompt_cache_retention"] = Value::String(retention.clone());
            }
        }
    }

    fn parse_chat_completions_usage(&self, json: &Value) -> Option<TokenUsage> {
        let input = json["usage"]["prompt_tokens"].as_u64()?;
        let output = json["usage"]["completion_tokens"].as_u64()?;
        let cached_input = if self.id == "deepseek" {
            json["usage"]["prompt_cache_hit_tokens"]
                .as_u64()
                .map(|value| value as u32)
        } else {
            json["usage"]["prompt_tokens_details"]["cached_tokens"]
                .as_u64()
                .map(|value| value as u32)
        };
        let cache_miss_input = if self.id == "deepseek" {
            json["usage"]["prompt_cache_miss_tokens"]
                .as_u64()
                .map(|value| value as u32)
        } else {
            cached_input.map(|cached| (input as u32).saturating_sub(cached))
        };

        Some(TokenUsage {
            input: input as u32,
            output: output as u32,
            cached_input,
            cache_miss_input,
        })
    }

    // ── Responses API helpers ─────────────────────────────────────────────────

    fn parse_responses_api_usage(&self, json: &Value) -> Option<TokenUsage> {
        let input = json["usage"]["input_tokens"].as_u64()?;
        let output = json["usage"]["output_tokens"].as_u64()?;
        let cached_input = json["usage"]["input_tokens_details"]["cached_tokens"]
            .as_u64()
            .map(|value| value as u32);
        let cache_miss_input = cached_input.map(|cached| (input as u32).saturating_sub(cached));
        Some(TokenUsage {
            input: input as u32,
            output: output as u32,
            cached_input,
            cache_miss_input,
        })
    }

    async fn call_responses(
        &self,
        client: &Client,
        req: &LlmRequest<'_>,
    ) -> Result<LlmResponse, String> {
        let url = format!("{}/responses", self.base_url);

        let mut body = serde_json::json!({
            "model": req.model,
            "instructions": req.structured.flatten_system(),
            "input": responses_api_input(req),
        });

        if req.json_mode {
            if req.json_schema_strict && self.supports_json_schema() {
                // Responses API: fields go directly in text.format, no "json_schema" wrapper
                let s = judge_json_schema();
                body["text"] = serde_json::json!({"format": {
                    "type": "json_schema",
                    "name": s["name"],
                    "strict": s["strict"],
                    "schema": s["schema"]
                }});
            } else {
                body["text"] = serde_json::json!({"format": {"type": "json_object"}});
            }
        }
        self.apply_reasoning_effort(req, &mut body);
        self.apply_temperature(req, &mut body);
        self.apply_cache_fields(req, &mut body);

        let resp = client
            .post(&url)
            .header("Authorization", format!("Bearer {}", req.api_key))
            .json(&body)
            .send()
            .await
            .map_err(|e| format_transport_error(self.id, "request", e))?;

        let status = resp.status();
        let response_headers = resp.headers().clone();
        let text = resp
            .text()
            .await
            .map_err(|e| format_transport_error(self.id, "response read", e))?;

        if !status.is_success() {
            return Err(with_retry_after(
                format_api_error("OpenAI", status, &text),
                &response_headers,
            ));
        }

        let json: Value =
            serde_json::from_str(&text).map_err(|e| format!("Failed to parse response: {e}"))?;

        if json["status"].as_str() == Some("incomplete")
            || json["incomplete_details"]["reason"].as_str() == Some("max_output_tokens")
        {
            return Err("OpenAI response was truncated at the output token limit".to_string());
        }

        let content = json["output"]
            .as_array()
            .and_then(|items| {
                items
                    .iter()
                    .find(|item| item["type"].as_str() == Some("message"))
            })
            .and_then(|msg| msg["content"][0]["text"].as_str())
            .map(String::from)
            .ok_or_else(|| "No text in Responses API output".to_string())?;

        let usage = self.parse_responses_api_usage(&json);
        Ok(LlmResponse { content, usage })
    }

    async fn build_responses_streaming_request(
        &self,
        client: &Client,
        req: &LlmRequest<'_>,
    ) -> Result<reqwest::Response, String> {
        let url = format!("{}/responses", self.base_url);

        let mut body = serde_json::json!({
            "model": req.model,
            "instructions": req.structured.flatten_system(),
            "input": responses_api_input(req),
            "stream": true,
        });
        if req.json_mode {
            if req.json_schema_strict && self.supports_json_schema() {
                // Responses API: fields go directly in text.format, no "json_schema" wrapper
                let s = judge_json_schema();
                body["text"] = serde_json::json!({"format": {
                    "type": "json_schema",
                    "name": s["name"],
                    "strict": s["strict"],
                    "schema": s["schema"]
                }});
            } else {
                body["text"] = serde_json::json!({"format": {"type": "json_object"}});
            }
        }
        self.apply_reasoning_effort(req, &mut body);
        self.apply_temperature(req, &mut body);
        self.apply_cache_fields(req, &mut body);

        client
            .post(&url)
            .header("Authorization", format!("Bearer {}", req.api_key))
            .json(&body)
            .send()
            .await
            .map_err(|e| format_transport_error(self.id, "request", e))
    }
}

#[async_trait]
impl LlmProvider for OpenAiCompatibleProvider {
    fn id(&self) -> &'static str {
        self.id
    }

    fn display_name(&self) -> &'static str {
        self.display_name
    }

    fn default_test_model(&self) -> &'static str {
        self.test_model
    }

    fn stream_timeouts(&self) -> StreamTimeouts {
        default_stream_timeouts()
    }

    fn stream_format(&self) -> StreamFormat {
        StreamFormat::Sse
    }

    fn http_client(&self) -> Result<Client, String> {
        build_default_http_client()
    }

    fn extract_streaming_token(&self, data: &str) -> Option<String> {
        let json: Value = serde_json::from_str(data).ok()?;
        if self.use_responses_api {
            if json["type"].as_str() != Some("response.output_text.delta") {
                return None;
            }
            return json["delta"].as_str().map(String::from);
        }
        json["choices"][0]["delta"]["content"]
            .as_str()
            .map(String::from)
    }

    fn update_streaming_usage(&self, data: &str, state: &mut UsageAccumulator) {
        let Ok(json) = serde_json::from_str::<Value>(data) else {
            return;
        };

        if self.use_responses_api {
            if json["type"].as_str() != Some("response.completed") {
                return;
            }
            let usage = &json["response"]["usage"];
            if let (Some(i), Some(o)) = (
                usage["input_tokens"].as_u64(),
                usage["output_tokens"].as_u64(),
            ) {
                state.latest_input = Some(i as u32);
                state.latest_output = Some(o as u32);
                state.latest_cached_input = usage["input_tokens_details"]["cached_tokens"]
                    .as_u64()
                    .map(|value| value as u32);
                state.latest_cache_miss_input = state
                    .latest_cached_input
                    .map(|cached| (i as u32).saturating_sub(cached));
            }
            return;
        }

        // Chat Completions path (DeepSeek)
        if let (Some(i), Some(o)) = (
            json["usage"]["prompt_tokens"].as_u64(),
            json["usage"]["completion_tokens"].as_u64(),
        ) {
            state.latest_input = Some(i as u32);
            state.latest_output = Some(o as u32);
            state.latest_cached_input = if self.id == "deepseek" {
                json["usage"]["prompt_cache_hit_tokens"]
                    .as_u64()
                    .map(|value| value as u32)
            } else {
                json["usage"]["prompt_tokens_details"]["cached_tokens"]
                    .as_u64()
                    .map(|value| value as u32)
            };
            state.latest_cache_miss_input = if self.id == "deepseek" {
                json["usage"]["prompt_cache_miss_tokens"]
                    .as_u64()
                    .map(|value| value as u32)
            } else {
                state
                    .latest_cached_input
                    .map(|cached| (i as u32).saturating_sub(cached))
            };
        }
    }

    fn streaming_completion_error(&self, data: &str) -> Option<String> {
        let json: Value = serde_json::from_str(data).ok()?;
        if self.use_responses_api {
            if json["type"].as_str() == Some("response.completed")
                && (json["response"]["status"].as_str() == Some("incomplete")
                    || json["response"]["incomplete_details"]["reason"].as_str()
                        == Some("max_output_tokens"))
            {
                return Some("OpenAI response was truncated at the output token limit".to_string());
            }
            return None;
        }

        if json["choices"][0]["finish_reason"].as_str() == Some("length") {
            return Some("Provider response was truncated at the output token limit".to_string());
        }
        None
    }

    async fn call(&self, client: &Client, req: &LlmRequest<'_>) -> Result<LlmResponse, String> {
        if self.use_responses_api {
            return self.call_responses(client, req).await;
        }

        // Chat Completions path
        let url = format!("{}/chat/completions", self.base_url);

        let mut body = serde_json::json!({
            "model": req.model,
            "messages": [
                {"role": "system", "content": req.structured.flatten_system()},
                {"role": "user", "content": chat_completions_user_content(req)}
            ]
        });

        if req.json_mode {
            if req.json_schema_strict && self.supports_json_schema() {
                body["response_format"] =
                    serde_json::json!({"type": "json_schema", "json_schema": judge_json_schema()});
            } else {
                body["response_format"] = serde_json::json!({"type": "json_object"});
            }
        }
        self.apply_cache_fields(req, &mut body);
        self.apply_reasoning_effort(req, &mut body);
        self.apply_output_limit(req, &mut body);
        self.apply_temperature(req, &mut body);

        let mut request = client.post(&url).json(&body);
        if !req.api_key.is_empty() {
            request = request.header("Authorization", format!("Bearer {}", req.api_key));
        }

        let resp = request
            .send()
            .await
            .map_err(|e| format_transport_error(self.id, "request", e))?;

        let status = resp.status();
        let response_headers = resp.headers().clone();
        let text = resp
            .text()
            .await
            .map_err(|e| format_transport_error(self.id, "response read", e))?;

        if !status.is_success() {
            return Err(with_retry_after(
                format_api_error(provider_label_from_url(&self.base_url), status, &text),
                &response_headers,
            ));
        }

        let json: Value =
            serde_json::from_str(&text).map_err(|e| format!("Failed to parse response: {e}"))?;

        if json["choices"][0]["finish_reason"].as_str() == Some("length") {
            return Err("Provider response was truncated at the output token limit".to_string());
        }

        let content = json["choices"][0]["message"]["content"]
            .as_str()
            .map(String::from)
            .ok_or_else(|| "No content in response".to_string())?;

        let usage = self.parse_chat_completions_usage(&json);
        Ok(LlmResponse { content, usage })
    }

    async fn build_streaming_request(
        &self,
        client: &Client,
        req: &LlmRequest<'_>,
    ) -> Result<reqwest::Response, String> {
        if self.use_responses_api {
            return self.build_responses_streaming_request(client, req).await;
        }

        // Chat Completions path
        let url = format!("{}/chat/completions", self.base_url);

        let mut body = serde_json::json!({
            "model": req.model,
            "messages": [
                {"role": "system", "content": req.structured.flatten_system()},
                {"role": "user", "content": chat_completions_user_content(req)}
            ],
            "stream": true,
            "stream_options": {"include_usage": true}
        });
        if req.json_mode {
            if req.json_schema_strict && self.supports_json_schema() {
                body["response_format"] =
                    serde_json::json!({"type": "json_schema", "json_schema": judge_json_schema()});
            } else {
                body["response_format"] = serde_json::json!({"type": "json_object"});
            }
        }
        self.apply_cache_fields(req, &mut body);
        self.apply_reasoning_effort(req, &mut body);
        self.apply_output_limit(req, &mut body);
        self.apply_temperature(req, &mut body);

        let mut request = client.post(&url).json(&body);
        if !req.api_key.is_empty() {
            request = request.header("Authorization", format!("Bearer {}", req.api_key));
        }

        request
            .send()
            .await
            .map_err(|e| format_transport_error(self.id, "request", e))
    }
}

#[cfg(test)]
mod temperature_tests {
    use super::*;
    use crate::llm::types::{
        OpenAiCacheConfig, PromptBlock, ProviderRuntimeConfig, StructuredPrompt,
    };

    fn request_with(
        provider_options: Option<&'static ProviderRuntimeConfig>,
    ) -> LlmRequest<'static> {
        let structured = Box::leak(Box::new(StructuredPrompt {
            system: vec![PromptBlock {
                text: "system".to_string(),
                cacheable: false,
            }],
            user: "hello".to_string(),
            images: Vec::new(),
        }));
        LlmRequest {
            model: "gpt-5.1",
            structured,
            api_key: "key",
            json_mode: false,
            json_schema_strict: false,
            provider_options,
        }
    }

    fn openai_config(
        reasoning_effort: Option<&str>,
        temperature: Option<f32>,
    ) -> &'static ProviderRuntimeConfig {
        Box::leak(Box::new(ProviderRuntimeConfig {
            ollama: None,
            openai: Some(OpenAiCacheConfig {
                prompt_cache_key: None,
                prompt_cache_retention: None,
                reasoning_effort: reasoning_effort.map(str::to_string),
                temperature,
                max_output_tokens: None,
            }),
            deepseek: None,
            gemini: None,
            deepl: None,
            anthropic: None,
        }))
    }

    #[test]
    fn applies_temperature_when_reasoning_not_requested() {
        let prov = openai();
        let req = request_with(Some(openai_config(None, Some(0.3))));
        let mut body = serde_json::json!({});
        prov.apply_temperature(&req, &mut body);
        assert_eq!(body["temperature"], serde_json::json!(0.3_f32));
    }

    #[test]
    fn skips_temperature_when_reasoning_is_active() {
        let prov = openai();
        let req = request_with(Some(openai_config(Some("high"), Some(0.3))));
        let mut body = serde_json::json!({});
        prov.apply_temperature(&req, &mut body);
        assert!(body.get("temperature").is_none());
    }

    #[test]
    fn sends_every_openai_level_including_off_and_max() {
        let prov = openai();
        for effort in ["none", "low", "medium", "high", "xhigh", "max"] {
            let req = request_with(Some(openai_config(Some(effort), None)));
            let mut body = serde_json::json!({});
            prov.apply_reasoning_effort(&req, &mut body);
            assert_eq!(body["reasoning"]["effort"], effort);
        }
    }

    #[test]
    fn deepseek_receives_its_own_levels_and_the_answer_limit() {
        let prov = deepseek();
        let config = |effort: &str| -> &'static ProviderRuntimeConfig {
            Box::leak(Box::new(ProviderRuntimeConfig {
                ollama: None,
                openai: None,
                deepseek: Some(OpenAiCacheConfig {
                    prompt_cache_key: None,
                    prompt_cache_retention: None,
                    reasoning_effort: Some(effort.to_string()),
                    max_output_tokens: Some(393_216),
                    temperature: None,
                }),
                gemini: None,
                deepl: None,
                anthropic: None,
            }))
        };
        for effort in ["none", "low", "high", "max"] {
            let req = request_with(Some(config(effort)));
            let mut body = serde_json::json!({});
            prov.apply_reasoning_effort(&req, &mut body);
            prov.apply_output_limit(&req, &mut body);
            assert_eq!(body["reasoning_effort"], effort);
            assert_eq!(body["max_tokens"], 393_216);
        }
    }

    #[test]
    fn sends_temperature_with_reasoning_off() {
        let prov = openai();
        let req = request_with(Some(openai_config(Some("none"), Some(0.3))));
        let mut body = serde_json::json!({});
        prov.apply_temperature(&req, &mut body);
        assert_eq!(body["temperature"], serde_json::json!(0.3_f32));
    }

    #[test]
    fn clamps_out_of_range_temperature() {
        let prov = openai();
        let req = request_with(Some(openai_config(None, Some(5.0))));
        let mut body = serde_json::json!({});
        prov.apply_temperature(&req, &mut body);
        assert_eq!(body["temperature"], serde_json::json!(2.0));
    }

    #[test]
    fn only_openai_uses_the_native_schema_format() {
        assert!(openai().supports_json_schema());
        assert!(!deepseek().supports_json_schema());
        assert!(!custom_endpoint("https://example.test".to_string()).supports_json_schema());
    }
}

#[cfg(test)]
mod ocr_cache_key_tests {
    use super::*;
    use crate::llm::types::ImageAttachment;

    /// Cache fields OpenAI receives for an OCR call with `document_prompt`.
    fn ocr_cache_fields(document_prompt: &str) -> Value {
        let structured = crate::llm::prompts::build_ocr_prompt(
            document_prompt,
            false,
            ImageAttachment {
                bytes: vec![0xFF, 0xD8, 0xFF],
                media_type: "image/jpeg".to_string(),
            },
        );
        let options = crate::ocr::handler::ocr_provider_options(None);
        let req = LlmRequest {
            model: "gpt-5.6-terra",
            structured: &structured,
            api_key: "key",
            json_mode: false,
            json_schema_strict: false,
            provider_options: Some(&options),
        };
        let mut body = serde_json::json!({});
        openai().apply_cache_fields(&req, &mut body);
        body
    }

    #[test]
    fn ocr_cache_key_is_stable_for_the_same_document_prompt() {
        assert_eq!(
            ocr_cache_fields("Prompt A")["prompt_cache_key"],
            ocr_cache_fields("Prompt A")["prompt_cache_key"]
        );
    }

    #[test]
    fn ocr_cache_key_differs_between_document_prompts() {
        assert_ne!(
            ocr_cache_fields("Prompt A")["prompt_cache_key"],
            ocr_cache_fields("Prompt B")["prompt_cache_key"]
        );
    }

    #[test]
    fn ocr_requests_send_no_retention_override() {
        assert!(ocr_cache_fields("Prompt A")
            .get("prompt_cache_retention")
            .is_none());
    }
}
