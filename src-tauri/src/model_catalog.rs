//! Elenco dei modelli sincronizzato dalle fonti in rete.
//!
//! L'app include un elenco; «Sincronizza modelli» ne costruisce uno nuovo. Qui
//! solo il trasporto: la chiave si legge e si usa nel backend, e l'elenco già
//! validato dal frontend si conserva nella cartella dei dati.

use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};

use serde::Serialize;
use serde_json::{Map, Value};

use crate::llm::providers::gemini::API_KEY_HEADER;
use crate::llm::stream::shared_cloud_http_client;

const MODELS_DEV_URL: &str = "https://models.dev/api.json";
pub(crate) const MODELS_DIR: &str = "models";

/// Un servizio con una sincronizzazione.
struct ModelSource {
    /// Id del provider; è anche il nome del file salvato.
    provider: &'static str,
    url: &'static str,
    /// Campo della risposta che contiene l'elenco.
    list_field: &'static str,
    /// Nome del servizio in models.dev.
    details_field: &'static str,
}

const MODEL_SOURCES: [ModelSource; 4] = [
    ModelSource {
        provider: "openai",
        url: "https://api.openai.com/v1/models",
        list_field: "data",
        details_field: "openai",
    },
    ModelSource {
        provider: "anthropic",
        url: "https://api.anthropic.com/v1/models?limit=1000",
        list_field: "data",
        details_field: "anthropic",
    },
    ModelSource {
        provider: "gemini",
        url: "https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000",
        list_field: "models",
        details_field: "google",
    },
    ModelSource {
        provider: "deepseek",
        url: "https://api.deepseek.com/models",
        list_field: "data",
        details_field: "deepseek",
    },
];

#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ModelSources {
    /// Modelli disponibili con la chiave, come li dichiara il provider.
    available: Value,
    /// Prezzi, limiti e capacità secondo models.dev, per id di modello.
    details: Value,
}

fn model_source(provider: &str) -> Result<&'static ModelSource, String> {
    MODEL_SOURCES
        .iter()
        .find(|source| source.provider == provider)
        .ok_or_else(|| format!("Model sync is not available for {provider}"))
}

fn authenticate(
    request: reqwest::RequestBuilder,
    provider: &str,
    api_key: &str,
) -> reqwest::RequestBuilder {
    match provider {
        "anthropic" => request
            .header("x-api-key", api_key)
            .header("anthropic-version", "2023-06-01"),
        "gemini" => request.header(API_KEY_HEADER, api_key),
        _ => request.bearer_auth(api_key),
    }
}

async fn fetch_json(request: reqwest::RequestBuilder, source: &str) -> Result<Value, String> {
    let response = request
        .send()
        .await
        .map_err(|error| format!("{source}: {error}"))?;
    let status = response.status();
    if !status.is_success() {
        return Err(format!("{source}: HTTP {}", status.as_u16()));
    }
    response
        .json()
        .await
        .map_err(|error| format!("{source}: {error}"))
}

async fn fetch_sources(
    client: &reqwest::Client,
    source: &ModelSource,
    api_key: &str,
    available_url: &str,
    details_url: &str,
) -> Result<ModelSources, String> {
    let provider = source.provider;
    let (mut available, mut details) = tokio::try_join!(
        fetch_json(
            authenticate(client.get(available_url), provider, api_key),
            provider
        ),
        fetch_json(client.get(details_url), "models.dev"),
    )?;
    // Dell'intero catalogo pubblico (oltre 7 MB) al frontend serve un provider.
    let details = details
        .get_mut(source.details_field)
        .and_then(|entry| entry.get_mut("models"))
        .filter(|models| models.is_object())
        .map(Value::take)
        .ok_or_else(|| format!("models.dev: no models for {provider}"))?;
    let available = available
        .get_mut(source.list_field)
        .filter(|data| data.is_array())
        .map(Value::take)
        .ok_or_else(|| format!("{provider}: unexpected model list"))?;
    Ok(ModelSources { available, details })
}

#[tauri::command]
pub async fn model_catalog_fetch_sources(
    app: tauri::AppHandle,
    provider: String,
) -> Result<ModelSources, String> {
    let source = model_source(&provider)?;
    let api_key = crate::keystore::get_api_key(&app, &provider)?;
    let client = shared_cloud_http_client()?;
    fetch_sources(&client, source, &api_key, source.url, MODELS_DEV_URL).await
}

fn catalog_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    Ok(crate::storage_config::resolve_data_dir(app)?.join(MODELS_DIR))
}

fn read_catalogs(dir: &Path) -> Result<BTreeMap<String, String>, String> {
    MODEL_SOURCES
        .iter()
        .map(|source| source.provider)
        .map(|provider| (provider, dir.join(format!("{provider}.json"))))
        .filter(|(_, path)| path.exists())
        .map(|(provider, path)| {
            fs::read_to_string(&path)
                .map(|text| (provider.to_string(), text))
                .map_err(|error| error.to_string())
        })
        .collect()
}

/// Il file passa da una copia temporanea: un'interruzione lascia l'elenco precedente intero.
fn write_catalog(dir: &Path, provider: &str, text: &str) -> Result<(), String> {
    model_source(provider)?;
    serde_json::from_str::<Map<String, Value>>(text)
        .map_err(|error| format!("Invalid model catalog: {error}"))?;
    fs::create_dir_all(dir).map_err(|error| error.to_string())?;
    let temporary = dir.join(format!("{provider}.json.tmp"));
    fs::write(&temporary, text).map_err(|error| error.to_string())?;
    fs::rename(&temporary, dir.join(format!("{provider}.json"))).map_err(|error| error.to_string())
}

/// Gli elenchi sincronizzati, come testo JSON per provider.
#[tauri::command]
pub fn model_catalog_read_saved(app: tauri::AppHandle) -> Result<BTreeMap<String, String>, String> {
    read_catalogs(&catalog_dir(&app)?)
}

#[tauri::command]
pub fn model_catalog_save(
    app: tauri::AppHandle,
    provider: String,
    catalog: String,
) -> Result<(), String> {
    write_catalog(&catalog_dir(&app)?, &provider, &catalog)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    use wiremock::matchers::{header, method, path};
    use wiremock::{Mock, MockServer, ResponseTemplate};

    fn temp_dir(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("glossa-models-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        dir
    }

    async fn server(available: ResponseTemplate, details: ResponseTemplate) -> MockServer {
        let server = MockServer::start().await;
        Mock::given(method("GET"))
            .and(path("/models"))
            .and(header("authorization", "Bearer secret"))
            .respond_with(available)
            .mount(&server)
            .await;
        Mock::given(method("GET"))
            .and(path("/details"))
            .respond_with(details)
            .mount(&server)
            .await;
        server
    }

    async fn fetch_from(server: &MockServer) -> Result<ModelSources, String> {
        fetch_sources(
            &reqwest::Client::new(),
            model_source("openai")?,
            "secret",
            &format!("{}/models", server.uri()),
            &format!("{}/details", server.uri()),
        )
        .await
    }

    fn details() -> ResponseTemplate {
        ResponseTemplate::new(200).set_body_json(json!({
            "openai": { "models": { "gpt-6-luna": { "id": "gpt-6-luna" } } },
            "other": { "models": {} }
        }))
    }

    #[tokio::test]
    async fn returns_only_the_requested_provider_and_keeps_the_key_from_models_dev() {
        let server = server(
            ResponseTemplate::new(200).set_body_json(json!({ "data": [{ "id": "gpt-6-luna" }] })),
            details(),
        )
        .await;
        let sources = fetch_from(&server).await.expect("sources");
        assert_eq!(sources.available, json!([{ "id": "gpt-6-luna" }]));
        assert_eq!(
            sources.details,
            json!({ "gpt-6-luna": { "id": "gpt-6-luna" } })
        );
        let requests = server.received_requests().await.expect("requests");
        let public = requests
            .iter()
            .find(|request| request.url.path() == "/details")
            .expect("details request");
        assert!(!public.headers.contains_key("authorization"));
    }

    #[tokio::test]
    async fn each_service_receives_its_key_only_in_its_own_header() -> Result<(), String> {
        for (provider, name, list_field) in [
            ("anthropic", "x-api-key", "data"),
            ("gemini", "x-goog-api-key", "models"),
        ] {
            let source = model_source(provider)?;
            let server = MockServer::start().await;
            Mock::given(method("GET"))
                .and(path("/models"))
                .and(header(name, "secret"))
                .respond_with(
                    ResponseTemplate::new(200).set_body_json(json!({ list_field: [{ "x": 1 }] })),
                )
                .mount(&server)
                .await;
            Mock::given(method("GET"))
                .and(path("/details"))
                .respond_with(
                    ResponseTemplate::new(200)
                        .set_body_json(json!({ source.details_field: { "models": { "m": {} } } })),
                )
                .mount(&server)
                .await;
            let sources = fetch_sources(
                &reqwest::Client::new(),
                source,
                "secret",
                &format!("{}/models", server.uri()),
                &format!("{}/details", server.uri()),
            )
            .await?;
            assert_eq!(sources.available, json!([{ "x": 1 }]));
            let requests = server.received_requests().await.expect("requests");
            assert!(requests
                .iter()
                .all(|request| !request.url.as_str().contains("secret")));
        }
        Ok(())
    }

    #[tokio::test]
    async fn reports_the_status_of_a_rejected_key_without_the_key() {
        let server = server(ResponseTemplate::new(401), details()).await;
        assert_eq!(
            fetch_from(&server).await,
            Err("openai: HTTP 401".to_string())
        );
    }

    #[tokio::test]
    async fn rejects_an_unexpected_list_format() {
        let server = server(
            ResponseTemplate::new(200).set_body_json(json!({ "models": [] })),
            details(),
        )
        .await;
        assert!(fetch_from(&server).await.is_err());
    }

    #[test]
    fn saved_catalog_is_read_back_and_survives_invalid_input() -> Result<(), String> {
        let dir = temp_dir("roundtrip");
        assert!(read_catalogs(&dir)?.is_empty());
        write_catalog(&dir, "openai", r#"{"models":[]}"#)?;
        assert!(write_catalog(&dir, "openai", "not json").is_err());
        assert!(write_catalog(&dir, "../escape", "{}").is_err());
        assert_eq!(
            read_catalogs(&dir)?.get("openai").map(String::as_str),
            Some(r#"{"models":[]}"#)
        );
        let _ = fs::remove_dir_all(&dir);
        Ok(())
    }
}
