use async_trait::async_trait;
use reqwest::Client;
use serde_json::json;
use serde_json::Value;
use std::collections::hash_map::DefaultHasher;
use std::collections::HashMap;
use std::hash::{Hash, Hasher};
use std::sync::{LazyLock, Mutex};
use std::time::{Duration, Instant};

use super::{format_api_error, with_retry_after};
use crate::llm::provider::{
    LlmProvider, LlmRequest, LlmResponse, StreamFormat, TokenUsage, UsageAccumulator,
};
use crate::llm::stream::{
    build_default_http_client, default_stream_timeouts, format_transport_error, StreamTimeouts,
};
use crate::llm::types::GeminiCacheConfig;

/// La chiave sta nell'intestazione: nell'indirizzo finirebbe in errori e log.
pub(crate) const API_KEY_HEADER: &str = "x-goog-api-key";

pub struct GeminiProvider;

struct GeminiCacheEntry {
    name: String,
    created_at: Instant,
}

static GEMINI_CACHE_NAMES: LazyLock<Mutex<HashMap<String, GeminiCacheEntry>>> =
    LazyLock::new(|| Mutex::new(HashMap::new()));

fn estimate_tokens(text: &str) -> usize {
    let words = text.split_whitespace().count();
    words + words / 3
}

fn min_explicit_cache_tokens(model: &str) -> usize {
    if model.to_ascii_lowercase().contains("pro") {
        8192
    } else {
        2048
    }
}

/// `parts` of the user turn. Just the text when there is no image — byte for
/// byte what every existing pipeline sent before OCR (#220) — image parts
/// (`inline_data`) before the text part otherwise.
fn gemini_user_parts(req: &LlmRequest<'_>) -> Value {
    let mut parts: Vec<Value> = req
        .structured
        .images_base64()
        .into_iter()
        .map(|(media_type, data)| {
            json!({ "inline_data": { "mime_type": media_type, "data": data } })
        })
        .collect();
    parts.push(json!({ "text": req.structured.user }));
    Value::Array(parts)
}

#[async_trait]
impl LlmProvider for GeminiProvider {
    fn id(&self) -> &'static str {
        "gemini"
    }

    fn display_name(&self) -> &'static str {
        "Gemini"
    }

    fn default_test_model(&self) -> &'static str {
        "gemini-3-flash-preview"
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
        response_text(&json)
    }

    fn update_streaming_usage(&self, data: &str, state: &mut UsageAccumulator) {
        if let Ok(json) = serde_json::from_str::<Value>(data) {
            if let (Some(i), Some(o)) = (
                json["usageMetadata"]["promptTokenCount"].as_u64(),
                output_tokens(&json["usageMetadata"]),
            ) {
                state.latest_input = Some(i as u32);
                state.latest_output = Some(o as u32);
                state.latest_cached_input = json["usageMetadata"]["cachedContentTokenCount"]
                    .as_u64()
                    .map(|value| value as u32);
                state.latest_cache_miss_input = state
                    .latest_cached_input
                    .map(|cached| (i as u32).saturating_sub(cached));
            }
        }
    }

    fn streaming_completion_error(&self, data: &str) -> Option<String> {
        let json: Value = serde_json::from_str(data).ok()?;
        if json["candidates"][0]["finishReason"].as_str() == Some("MAX_TOKENS") {
            return Some("Gemini response was truncated at the output token limit".to_string());
        }
        None
    }

    async fn call(&self, client: &Client, req: &LlmRequest<'_>) -> Result<LlmResponse, String> {
        let url = format!(
            "https://generativelanguage.googleapis.com/v1beta/models/{}:generateContent",
            req.model
        );

        let mut gen_config = generation_config(req);
        apply_thinking_config(req, &mut gen_config);
        apply_temperature_config(req, &mut gen_config);

        let mut body = serde_json::json!({
            "contents": [{ "role": "user", "parts": gemini_user_parts(req) }],
            "generationConfig": gen_config
        });

        if let Some(cache_name) = ensure_gemini_cached_content(client, req).await? {
            body["cachedContent"] = Value::String(cache_name);
        } else {
            body["systemInstruction"] =
                serde_json::json!({ "parts": [{"text": req.structured.flatten_system()}] });
        }

        let resp = client
            .post(&url)
            .header(API_KEY_HEADER, req.api_key)
            .json(&body)
            .send()
            .await
            .map_err(|e| format_transport_error("gemini", "request", e))?;

        let status = resp.status();
        let response_headers = resp.headers().clone();
        let text = resp
            .text()
            .await
            .map_err(|e| format_transport_error("gemini", "response read", e))?;

        if !status.is_success() {
            if text.to_ascii_lowercase().contains("cachedcontent")
                || text.to_ascii_lowercase().contains("cached content")
            {
                invalidate_gemini_cache(req);
            }
            return Err(with_retry_after(
                format_api_error("Gemini", status, &text),
                &response_headers,
            ));
        }

        let json: Value = serde_json::from_str(&text)
            .map_err(|e| format!("Failed to parse Gemini response: {e}"))?;

        if json["candidates"][0]["finishReason"].as_str() == Some("MAX_TOKENS") {
            return Err("Gemini response was truncated at the output token limit".to_string());
        }

        let content =
            response_text(&json).ok_or_else(|| "No text in Gemini response".to_string())?;

        let usage = match (
            json["usageMetadata"]["promptTokenCount"].as_u64(),
            output_tokens(&json["usageMetadata"]),
        ) {
            (Some(i), Some(o)) => {
                let cached_input = json["usageMetadata"]["cachedContentTokenCount"]
                    .as_u64()
                    .map(|value| value as u32);
                Some(TokenUsage {
                    input: i as u32,
                    output: o as u32,
                    cached_input,
                    cache_miss_input: cached_input.map(|cached| (i as u32).saturating_sub(cached)),
                })
            }
            _ => None,
        };

        Ok(LlmResponse { content, usage })
    }

    async fn build_streaming_request(
        &self,
        client: &Client,
        req: &LlmRequest<'_>,
    ) -> Result<reqwest::Response, String> {
        let url = format!(
            "https://generativelanguage.googleapis.com/v1beta/models/{}:streamGenerateContent?alt=sse",
            req.model
        );

        let mut gen_config = generation_config(req);
        apply_thinking_config(req, &mut gen_config);
        apply_temperature_config(req, &mut gen_config);

        let mut body = serde_json::json!({
            "contents": [{ "role": "user", "parts": gemini_user_parts(req) }],
            "generationConfig": gen_config
        });

        if let Some(cache_name) = ensure_gemini_cached_content(client, req).await? {
            body["cachedContent"] = Value::String(cache_name);
        } else {
            body["systemInstruction"] =
                serde_json::json!({ "parts": [{"text": req.structured.flatten_system()}] });
        }

        client
            .post(&url)
            .header(API_KEY_HEADER, req.api_key)
            .json(&body)
            .send()
            .await
            .map_err(|e| format_transport_error("gemini", "request", e))
    }
}

fn gemini_cache_config<'a>(req: &'a LlmRequest<'_>) -> Option<&'a GeminiCacheConfig> {
    req.provider_options.as_ref()?.gemini.as_ref()
}

fn generation_config(req: &LlmRequest<'_>) -> Value {
    if req.json_schema_strict {
        return json!({
            "responseFormat": {
                "text": {
                    "mimeType": "application/json",
                    "schema": crate::llm::types::audit_json_schema().clone()
                }
            }
        });
    }

    if req.json_mode {
        json!({ "responseMimeType": "application/json" })
    } else {
        json!({})
    }
}

fn apply_thinking_config(req: &LlmRequest<'_>, gen_config: &mut Value) {
    let Some(effort) = gemini_cache_config(req).and_then(|cfg| cfg.reasoning_effort.as_deref())
    else {
        return;
    };
    if req.model.starts_with("gemini-2.5") {
        let budget = match effort {
            "none" => 0,
            "low" => 1_024,
            "medium" => 8_192,
            // -1: the model decides how much to reason.
            _ => -1,
        };
        gen_config["thinkingConfig"] = json!({ "thinkingBudget": budget });
    } else if effort != "none" {
        gen_config["thinkingConfig"] = json!({ "thinkingLevel": effort.to_uppercase() });
    }
}

/// The answer without the parts marked as reasoning.
fn response_text(json: &Value) -> Option<String> {
    let text: String = json["candidates"][0]["content"]["parts"]
        .as_array()?
        .iter()
        .filter(|part| part["thought"].as_bool() != Some(true))
        .filter_map(|part| part["text"].as_str())
        .collect();
    (!text.is_empty()).then_some(text)
}

/// Output tokens, reasoning included: it is billed as output, and only the
/// total is certain to contain it.
fn output_tokens(usage: &Value) -> Option<u64> {
    let answer = usage["candidatesTokenCount"].as_u64();
    let from_total = usage["totalTokenCount"]
        .as_u64()
        .zip(usage["promptTokenCount"].as_u64())
        .map(|(total, prompt)| total.saturating_sub(prompt));
    answer.max(from_total)
}

/// Gemini 4 offers only the automatic cache.
fn supports_explicit_cache(model: &str) -> bool {
    model.starts_with("gemini-2.5") || model.starts_with("gemini-3")
}

/// Attaches `temperature` to `generationConfig`. Gemini accepts it while
/// reasoning; the frontend omits it for the models that ignore it.
fn apply_temperature_config(req: &LlmRequest<'_>, gen_config: &mut Value) {
    if let Some(temperature) = gemini_cache_config(req).and_then(|cfg| cfg.temperature) {
        gen_config["temperature"] = json!(temperature.clamp(0.0, 2.0));
    }
}

fn gemini_explicit_caching_enabled(req: &LlmRequest<'_>) -> bool {
    gemini_cache_config(req)
        .and_then(|config| config.explicit_caching)
        .unwrap_or(true)
}

fn gemini_cache_ttl_seconds(req: &LlmRequest<'_>) -> u32 {
    gemini_cache_config(req)
        .and_then(|config| config.cache_ttl_seconds)
        .filter(|value| *value > 0)
        .unwrap_or(3600)
}

fn gemini_cache_lookup_key(req: &LlmRequest<'_>) -> String {
    let mut hasher = DefaultHasher::new();
    req.api_key.hash(&mut hasher);
    req.model.hash(&mut hasher);
    req.structured.flatten_system().hash(&mut hasher);
    format!("gemini:{:016x}", hasher.finish())
}

fn gemini_cache_safety_window(req: &LlmRequest<'_>) -> Duration {
    let ttl = gemini_cache_ttl_seconds(req);
    let safety = ttl.saturating_div(10).max(60);
    Duration::from_secs(ttl.saturating_sub(safety) as u64)
}

fn invalidate_gemini_cache(req: &LlmRequest<'_>) {
    let key = gemini_cache_lookup_key(req);
    if let Ok(mut guard) = GEMINI_CACHE_NAMES.lock() {
        guard.remove(&key);
    }
}

async fn ensure_gemini_cached_content(
    client: &Client,
    req: &LlmRequest<'_>,
) -> Result<Option<String>, String> {
    if !gemini_explicit_caching_enabled(req) || !supports_explicit_cache(req.model) {
        return Ok(None);
    }

    let system_prompt = req.structured.flatten_system();
    if estimate_tokens(&system_prompt) < min_explicit_cache_tokens(req.model) {
        return Ok(None);
    }

    let cache_key = gemini_cache_lookup_key(req);
    if let Ok(guard) = GEMINI_CACHE_NAMES.lock() {
        if let Some(entry) = guard.get(&cache_key) {
            if entry.created_at.elapsed() < gemini_cache_safety_window(req) {
                log::debug!(
                    "Gemini explicit cache hit model={} cache_name={}",
                    req.model,
                    entry.name
                );
                return Ok(Some(entry.name.clone()));
            }
        }
    }

    let body = json!({
        "model": format!("models/{}", req.model),
        "systemInstruction": { "parts": [{ "text": system_prompt }] },
        "ttl": format!("{}s", gemini_cache_ttl_seconds(req)),
    });

    let resp = client
        .post("https://generativelanguage.googleapis.com/v1beta/cachedContents")
        .header(API_KEY_HEADER, req.api_key)
        .json(&body)
        .send()
        .await
        .map_err(|e| format_transport_error("gemini", "cache creation", e))?;

    let status = resp.status();
    let text = resp
        .text()
        .await
        .map_err(|e| format_transport_error("gemini", "cache response read", e))?;

    if !status.is_success() {
        log::warn!(
            "Gemini explicit cache creation failed (status={}); falling back to inline system prompt",
            status
        );
        return Ok(None);
    }

    let json: Value = serde_json::from_str(&text)
        .map_err(|e| format!("Failed to parse Gemini cache response: {e}"))?;
    let cache_name = json["name"]
        .as_str()
        .map(String::from)
        .ok_or_else(|| "Gemini cache creation did not return a cache name".to_string())?;

    log::info!(
        "Gemini explicit cache created model={} cache_name={} ttl_seconds={}",
        req.model,
        cache_name,
        gemini_cache_ttl_seconds(req),
    );

    if let Ok(mut guard) = GEMINI_CACHE_NAMES.lock() {
        guard.insert(
            cache_key,
            GeminiCacheEntry {
                name: cache_name.clone(),
                created_at: Instant::now(),
            },
        );
    }

    Ok(Some(cache_name))
}

#[cfg(test)]
mod temperature_tests {
    use super::*;
    use crate::llm::provider::LlmRequest;
    use crate::llm::types::{
        GeminiCacheConfig, ImageAttachment, PromptBlock, ProviderRuntimeConfig, StructuredPrompt,
    };

    #[test]
    fn image_part_precedes_user_text() {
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
        let parts = gemini_user_parts(&req);
        assert_eq!(parts[0]["inline_data"]["data"], "AQID");
        assert_eq!(parts[0]["inline_data"]["mime_type"], "image/png");
        assert_eq!(parts[1]["text"], "read page");
        assert_eq!(prompt.system[0].text, "stable");
    }

    fn request_with(gemini: Option<GeminiCacheConfig>) -> LlmRequest<'static> {
        let structured = Box::leak(Box::new(StructuredPrompt {
            system: vec![PromptBlock {
                text: "system".to_string(),
                cacheable: false,
            }],
            user: "hello".to_string(),
            images: Vec::new(),
        }));
        let provider_options = gemini.map(|gemini| {
            &*Box::leak(Box::new(ProviderRuntimeConfig {
                ollama: None,
                openai: None,
                deepseek: None,
                gemini: Some(gemini),
                deepl: None,
                anthropic: None,
            }))
        });
        LlmRequest {
            model: "gemini-3-pro",
            structured,
            api_key: "key",
            json_mode: false,
            json_schema_strict: false,
            provider_options,
        }
    }

    #[test]
    fn sets_temperature_when_configured() {
        let req = request_with(Some(GeminiCacheConfig {
            explicit_caching: None,
            cache_ttl_seconds: None,
            reasoning_effort: None,
            temperature: Some(0.4),
        }));
        let mut gen_config = serde_json::json!({});
        apply_temperature_config(&req, &mut gen_config);
        assert_eq!(gen_config["temperature"], serde_json::json!(0.4_f32));
    }

    #[test]
    fn gemini_2_5_receives_a_budget_beside_the_temperature() {
        let mut req = request_with(Some(GeminiCacheConfig {
            explicit_caching: None,
            cache_ttl_seconds: None,
            reasoning_effort: Some("medium".into()),
            temperature: Some(0.2),
        }));
        req.model = "gemini-2.5-flash";
        let mut gen_config = serde_json::json!({});
        apply_thinking_config(&req, &mut gen_config);
        apply_temperature_config(&req, &mut gen_config);
        assert_eq!(
            gen_config["thinkingConfig"]["thinkingBudget"],
            serde_json::json!(8192)
        );
        assert_eq!(gen_config["temperature"], serde_json::json!(0.2_f32));
    }

    #[test]
    fn later_models_receive_a_level_and_never_a_budget() {
        let mut req = request_with(Some(GeminiCacheConfig {
            explicit_caching: None,
            cache_ttl_seconds: None,
            reasoning_effort: Some("minimal".into()),
            temperature: None,
        }));
        req.model = "gemini-helium";
        let mut gen_config = serde_json::json!({});
        apply_thinking_config(&req, &mut gen_config);
        assert_eq!(
            gen_config["thinkingConfig"],
            serde_json::json!({ "thinkingLevel": "MINIMAL" })
        );
    }

    #[test]
    fn the_answer_joins_its_parts_and_skips_the_reasoning() {
        let json = serde_json::json!({ "candidates": [{ "content": { "parts": [
            { "text": "thinking", "thought": true }, { "text": "Ciao " }, { "text": "mondo" }
        ] } }] });
        assert_eq!(response_text(&json).as_deref(), Some("Ciao mondo"));
    }

    #[test]
    fn reasoning_tokens_count_as_output() {
        let usage = serde_json::json!({
            "promptTokenCount": 100, "candidatesTokenCount": 20, "totalTokenCount": 170
        });
        assert_eq!(output_tokens(&usage), Some(70));
        assert_eq!(
            output_tokens(&serde_json::json!({ "candidatesTokenCount": 20 })),
            Some(20)
        );
    }

    #[test]
    fn gemini_4_never_asks_for_an_explicit_cache() {
        assert!(!supports_explicit_cache("gemini-4-neon"));
        assert!(!supports_explicit_cache("gemini-helium"));
        assert!(supports_explicit_cache("gemini-3.6-flash"));
    }

    #[test]
    fn omits_temperature_when_unset() {
        let req = request_with(None);
        let mut gen_config = serde_json::json!({});
        apply_temperature_config(&req, &mut gen_config);
        assert!(gen_config.get("temperature").is_none());
    }

    #[test]
    fn strict_json_uses_response_format_schema() {
        let mut req = request_with(None);
        req.json_mode = true;
        req.json_schema_strict = true;

        let config = generation_config(&req);

        assert_eq!(
            config["responseFormat"]["text"]["mimeType"],
            "application/json"
        );
        assert_eq!(config["responseFormat"]["text"]["schema"]["type"], "object");
    }
}

#[cfg(test)]
mod ocr_cache_tests {
    use super::*;
    use crate::llm::types::ImageAttachment;

    #[test]
    fn ocr_requests_never_create_an_explicit_gemini_cache() {
        let long_prompt = "Transcribe the page faithfully. ".repeat(2_000);
        let structured = crate::llm::prompts::build_ocr_prompt(
            &long_prompt,
            false,
            ImageAttachment {
                bytes: vec![0xFF, 0xD8, 0xFF],
                media_type: "image/jpeg".to_string(),
            },
        );
        let options = crate::ocr::handler::ocr_provider_options(None);
        let req = LlmRequest {
            model: "gemini-2.5-flash",
            structured: &structured,
            api_key: "key",
            json_mode: false,
            json_schema_strict: false,
            provider_options: Some(&options),
        };
        assert!(!gemini_explicit_caching_enabled(&req));
    }
}
