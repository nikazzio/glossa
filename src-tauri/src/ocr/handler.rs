//! Gestore del lavoro OCR/HTR (#220): per ogni pagina, legge i byte
//! dell'immagine (deposito → cache di rete → deposito a misura più grande →
//! biblioteca remota, la stessa catena del visore), chiama il modello e
//! scrive revisione + righe di log. Tiene un `AppHandle` come `federation::SearchJob`:
//! `JobContext` non ne dà uno, e serve a risolvere provider e chiave API.

use async_trait::async_trait;
use serde::Deserialize;

use crate::httpcache::{commands as httpcache_commands, request::CacheRequest, Source};
use crate::images;
use crate::jobs::engine::{JobContext, JobHandler};
use crate::jobs::{ErrorKind, JobError, Outcome, Recovery, ResourceClass};
use crate::llm::pipeline::resolve_provider;
use crate::llm::prompts::build_ocr_prompt;
use crate::llm::provider::LlmRequest;
use crate::llm::types::{
    AnthropicConfig, GeminiCacheConfig, ImageAttachment, ProviderRuntimeConfig, StructuredPrompt,
};
use crate::ocr::log::{write_ocr_log, OcrLogEntry, OcrPhase, OcrPricing};
use crate::ocr::revisions::write_ocr_revision;

pub const JOB_TYPE: &str = "ocr_page";

/// Qualità JPEG di invio: stessa costante di `optimize`, non una nuova
/// convenzione — l'immagine mandata al modello non ha bisogno di più di
/// quanto basti già per una copia locale ricompressa.
const SEND_QUALITY: u8 = crate::optimize::DEFAULT_QUALITY;

/// Una pagina da leggere, con tutto già risolto al momento della messa in
/// coda: il lavoro resta interpretabile dopo un riavvio, e cambiare un prompt
/// dopo non altera un lavoro già accodato.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OcrPageConfig {
    pub segment_id: String,
    pub document_id: String,
    /// La `CacheRequest::Page` già risolta dal frontend: Rust non costruisce
    /// URL di biblioteca, li conosce solo chi ha aperto il visore.
    pub cache_request: CacheRequest,
    pub prompt: String,
    pub provider: String,
    pub model: String,
    /// Ragionamento e temperatura, già risolti alla messa in coda.
    #[serde(default)]
    pub provider_options: Option<ProviderRuntimeConfig>,
    /// Prezzi in vigore alla messa in coda; assenti se il listino non li ha.
    #[serde(default)]
    pub pricing: Option<OcrPricing>,
    #[serde(default)]
    pub ollama_base_url: Option<String>,
    pub image_edge: u32,
    /// Note separate dal testo (impostazione del workspace al momento della
    /// messa in coda): il prompt chiede le note a piè di pagina e la risposta
    /// le cede alla scheda Note.
    #[serde(default)]
    pub separate_notes: bool,
    /// Copie già sul computer da inviare così come sono, in ordine di
    /// preferenza (vuoto = immagine ottimizzata). Senza indirizzo remoto:
    /// quella che manca non si scarica, si passa alla successiva.
    #[serde(default)]
    pub local_requests: Vec<CacheRequest>,
    pub page_label: String,
}

/// L'immagine pronta da inviare, con quanto serve a descriverla nel log.
struct PreparedImage {
    bytes: Vec<u8>,
    media_type: &'static str,
    source: Source,
    kind: &'static str,
}

#[derive(Debug, Deserialize)]
pub struct OcrConfig {
    pub pages: Vec<OcrPageConfig>,
}

pub struct OcrJobHandler(pub tauri::AppHandle);

/// Classifica l'errore di una chiamata al modello a partire dal messaggio già
/// normalizzato dai provider (`llm::providers::format_api_error`, forma
/// `«<provider> API error (<status>): <motivo>»`). Serve perché il motore
/// lavori ritenta solo alcune categorie: marcare tutto come `Format`, come
/// nella prima stesura, significa non ritentare mai, nemmeno dopo un 429 o
/// una connessione caduta per due secondi.
fn classify_provider_error(message: &str) -> ErrorKind {
    let Some(status) = http_status_in(message) else {
        // Ollama scrive «timed out during» senza «request»: gira in locale e
        // non costa, quindi si ritenta.
        if message.contains("request timed out during") {
            return ErrorKind::TimedOut;
        }
        // Nessun codice di stato: la richiesta non è mai arrivata a
        // destinazione (DNS, connessione rifiutata).
        return ErrorKind::Transport;
    };
    match status {
        429 => ErrorKind::RateLimited,
        404 => ErrorKind::NotFound,
        408 | 500..=599 => ErrorKind::Transport,
        // 400, 401 e 403: richiesta sbagliata o chiave non autorizzata.
        // Ritentarle darebbe la stessa risposta, quindi si mostrano e basta.
        _ => ErrorKind::Format,
    }
}

fn http_status_in(message: &str) -> Option<u16> {
    let start = message.find("API error (")? + "API error (".len();
    // `StatusCode` si scrive col motivo: «429 Too Many Requests».
    let status = message[start..].split([' ', ')']).next()?;
    status.parse().ok()
}

/// `Retry-After` dichiarato dal servizio, propagato dai provider come marcatore
/// compatto in coda al messaggio. Quando c'è, il motore lavori lo preferisce al
/// proprio calcolo esponenziale.
fn declared_retry_after(message: &str) -> Option<std::time::Duration> {
    let start = message.find("retry-after-ms=")? + "retry-after-ms=".len();
    let digits: String = message[start..]
        .chars()
        .take_while(|c| c.is_ascii_digit())
        .collect();
    digits
        .parse::<u64>()
        .ok()
        .map(std::time::Duration::from_millis)
}

/// Esito della lettura di una pagina, per la riga di log finale.
enum PageOutcome {
    /// Revisione nuova scritta, con il suo numero progressivo.
    Written(i64),
    /// Testo identico all'ultima revisione: nessuna riga nuova, e va detto.
    Unchanged(i64),
}

#[async_trait]
impl JobHandler for OcrJobHandler {
    fn resource_class(&self) -> ResourceClass {
        ResourceClass::LanguageService
    }

    fn recovery(&self) -> Recovery {
        // Una chiamata interrotta a metà non lascia testo parziale utile: si
        // rifà la pagina da capo. Le pagine già scritte non si ripetono (sotto,
        // il controllo sul checkpoint), quindi "da capo" costa solo la pagina
        // in corso al momento dell'interruzione, non l'intero lavoro.
        Recovery::Restart
    }

    async fn run(&self, ctx: JobContext) -> Result<Outcome, JobError> {
        let config: OcrConfig = serde_json::from_str(&ctx.config).map_err(|error| {
            JobError::new(ErrorKind::Format, format!("configurazione OCR: {error}"))
        })?;
        if config.pages.is_empty() {
            return Ok(Outcome::Done);
        }

        // Segmenti già scritti in un tentativo precedente (interrotto da
        // pausa/riavvio): si saltano, non si rilegge il modello per loro.
        // L'elenco **cresce** a ogni pagina: sovrascriverlo con la sola
        // pagina appena finita farebbe rileggere (e ripagare) tutte le
        // precedenti alla ripresa.
        let mut done: Vec<String> = ctx
            .checkpoint
            .as_deref()
            .and_then(|raw| serde_json::from_str::<Vec<String>>(raw).ok())
            .unwrap_or_default();

        let total = config.pages.len();
        for (index, page) in config.pages.iter().enumerate() {
            if done.contains(&page.segment_id) {
                continue;
            }
            if ctx.cancel_requested() {
                return Ok(Outcome::Cancelled);
            }
            if ctx.pause_requested() {
                return Ok(Outcome::Paused);
            }

            ctx.report_progress(
                index as f64 / total as f64,
                Some(page.page_label.as_str()),
                None,
            )
            .await;

            self.run_page(&ctx, page).await?;

            done.push(page.segment_id.clone());
            let checkpoint = serde_json::to_string(&done)
                .map_err(|error| JobError::new(ErrorKind::Format, error.to_string()))?;
            ctx.save_checkpoint(&checkpoint)
                .await
                .map_err(|error| JobError::new(ErrorKind::Storage, error))?;
        }

        ctx.report_progress(1.0, None, None).await;
        Ok(Outcome::Done)
    }
}

impl OcrJobHandler {
    async fn run_page(&self, ctx: &JobContext, page: &OcrPageConfig) -> Result<(), JobError> {
        let started = std::time::Instant::now();

        self.log(
            ctx,
            page,
            LogRow {
                level: "info",
                phase: OcrPhase::Start,
                message: format!("lettura avviata — pagina {}", page.page_label),
                ..LogRow::default()
            },
            started,
        )
        .await?;

        let (provider, api_key) =
            match resolve_provider(&self.0, &page.provider, None, page.ollama_base_url.clone()) {
                Ok(resolved) => resolved,
                Err(error) => {
                    // Provider non configurato o chiave mancante: nessun tentativo
                    // successivo può cambiare la risposta.
                    return Err(self
                        .fail(ctx, page, started, ErrorKind::Format, &error)
                        .await);
                }
            };

        let image = match self.prepare_image(page).await {
            Ok(image) => image,
            Err((kind, message)) => {
                return Err(self.fail(ctx, page, started, kind, &message).await)
            }
        };
        // Misura reale di quello che parte, non quella chiesta: una copia più
        // piccola non viene ingrandita, e una copia locale parte com'è.
        let (width, height) = images::dimensions_of(&image.bytes).unwrap_or((0, 0));

        self.log(
            ctx,
            page,
            LogRow {
                level: "info",
                phase: OcrPhase::Image,
                message: format!(
                    "immagine pronta — {}, {width}×{height} px, {} kB inviati, {}",
                    image.kind,
                    image.bytes.len() / 1024,
                    source_label(image.source)
                ),
                ..LogRow::default()
            },
            started,
        )
        .await?;

        let structured = build_ocr_prompt(
            &page.prompt,
            page.separate_notes,
            ImageAttachment {
                bytes: image.bytes,
                media_type: image.media_type.to_string(),
            },
        );

        let sent_prompt = readable_prompt(&structured);
        self.log(
            ctx,
            page,
            LogRow {
                level: "info",
                phase: OcrPhase::Prompt,
                message: format!("prompt inviato — {} caratteri", sent_prompt.chars().count()),
                detail: Some(sent_prompt.clone()),
                detail_kind: Some("prompt"),
                ..LogRow::default()
            },
            started,
        )
        .await?;

        let provider_options = ocr_provider_options(page.provider_options.as_ref());
        let request = LlmRequest {
            model: &page.model,
            structured: &structured,
            api_key: &api_key,
            json_mode: false,
            json_schema_strict: false,
            provider_options: Some(&provider_options),
        };

        let client = match provider.http_client() {
            Ok(client) => client,
            Err(error) => {
                return Err(self
                    .fail(ctx, page, started, ErrorKind::Internal, &error)
                    .await)
            }
        };
        let response = match provider.call(&client, &request).await {
            Ok(response) => response,
            Err(error) => {
                let kind = classify_provider_error(&error);
                let mut failure = self.fail(ctx, page, started, kind, &error).await;
                failure.retry_after = declared_retry_after(&error);
                return Err(failure);
            }
        };

        if response.content.trim().is_empty() {
            return Err(self
                .fail(
                    ctx,
                    page,
                    started,
                    // La chiamata è andata a buon fine: il modello non ha
                    // trovato testo. Ritentare ripaga la stessa risposta.
                    ErrorKind::Format,
                    "il modello ha restituito una risposta vuota",
                )
                .await);
        }

        let segment_id = page.segment_id.clone();
        let extracted = page
            .separate_notes
            .then(|| crate::ocr::notes::extract_notes(&response.content));
        let text = extracted.as_ref().map_or_else(
            || response.content.clone(),
            |notes| notes.clean_text.clone(),
        );
        let notes_summary = extracted.as_ref().and_then(|notes| notes.stats.summary());
        let characters = text.chars().count();
        let write_result = ctx
            .with_database(move |conn| {
                // Testo e note insieme: una revisione senza le sue note (o il
                // contrario) lascerebbe la scheda Note fuori posto.
                let tx = conn
                    .unchecked_transaction()
                    .map_err(|error| format!("transazione lettura automatica: {error}"))?;
                let before = crate::ocr::revisions::latest_revision_number(&tx, &segment_id)?;
                let revision = write_ocr_revision(&tx, &segment_id, &text)?;
                if let Some(extracted) = &extracted {
                    crate::ocr::notes::replace_model_notes(&tx, &segment_id, &extracted.notes)?;
                }
                tx.commit()
                    .map_err(|error| format!("transazione lettura automatica: {error}"))?;
                Ok(if Some(revision.revision_number) == before {
                    PageOutcome::Unchanged(revision.revision_number)
                } else {
                    PageOutcome::Written(revision.revision_number)
                })
            })
            .await;
        let outcome = match write_result {
            Ok(outcome) => outcome,
            Err(error) => {
                return Err(self
                    .fail(ctx, page, started, ErrorKind::Storage, &error)
                    .await)
            }
        };

        let (level, message) = match outcome {
            PageOutcome::Written(number) => (
                "success",
                format!("trascrizione salvata — revisione {number}, {characters} caratteri"),
            ),
            PageOutcome::Unchanged(number) => (
                "warn",
                format!(
                    "testo identico alla revisione {number}: nessuna revisione nuova ({characters} caratteri)"
                ),
            ),
        };
        let message = match notes_summary {
            Some(summary) => format!("{message} · {summary}"),
            None => message,
        };

        self.log(
            ctx,
            page,
            LogRow {
                level,
                phase: OcrPhase::End,
                message,
                usage: response.usage,
                ..LogRow::default()
            },
            started,
        )
        .await?;

        Ok(())
    }

    /// La copia sul computer così com'è, se richiesta e presente; altrimenti
    /// l'immagine ottimizzata alla misura scelta. Una copia locale che manca
    /// non è un errore: si ripiega, e il log lo dice.
    async fn prepare_image(
        &self,
        page: &OcrPageConfig,
    ) -> Result<PreparedImage, (ErrorKind, String)> {
        for request in &page.local_requests {
            let Ok((source, bytes)) =
                httpcache_commands::bytes_and_source_of(&self.0, request).await
            else {
                continue;
            };
            if let Some(media_type) = images::media_type_of(&bytes) {
                return Ok(PreparedImage {
                    bytes,
                    media_type,
                    source,
                    kind: "copia sul computer, senza modifiche",
                });
            }
        }

        let (source, raw_bytes) =
            httpcache_commands::bytes_and_source_of(&self.0, &page.cache_request)
                .await
                .map_err(|error| {
                    if httpcache_commands::is_refusal(&error) {
                        return (
                            ErrorKind::Refused,
                            crate::iiif::gallica::REFUSED.to_string(),
                        );
                    }
                    (
                        ErrorKind::Transport,
                        format!("immagine non raggiungibile: {error}"),
                    )
                })?;
        let bytes = images::resize_jpeg(&raw_bytes, page.image_edge, SEND_QUALITY)
            .map_err(|error| (ErrorKind::Format, error.to_string()))?;
        let kind = if page.local_requests.is_empty() {
            "ottimizzata"
        } else {
            "ottimizzata (copia sul computer non trovata)"
        };
        Ok(PreparedImage {
            bytes,
            media_type: "image/jpeg",
            source,
            kind,
        })
    }

    /// Scrive la riga di log di errore e restituisce il `JobError` da propagare:
    /// ogni fallimento lascia un segno leggibile nel log OCR, mai un silenzio.
    async fn fail(
        &self,
        ctx: &JobContext,
        page: &OcrPageConfig,
        started: std::time::Instant,
        kind: ErrorKind,
        message: &str,
    ) -> JobError {
        let retryable = kind.is_retryable() && ctx.attempt < ctx.max_attempts;
        let suffix = if retryable {
            format!(
                " — nuovo tentativo ({} di {})",
                ctx.attempt, ctx.max_attempts
            )
        } else {
            String::new()
        };
        let logged = self
            .log(
                ctx,
                page,
                LogRow {
                    level: "error",
                    phase: OcrPhase::End,
                    message: format!("{message}{suffix}"),
                    detail: Some(message.to_string()),
                    detail_kind: Some("error"),
                    ..LogRow::default()
                },
                started,
            )
            .await;
        match logged {
            Ok(()) => JobError::new(kind, message.to_string()),
            Err(error) => error,
        }
    }

    async fn log(
        &self,
        ctx: &JobContext,
        page: &OcrPageConfig,
        row: LogRow,
        started: std::time::Instant,
    ) -> Result<(), JobError> {
        let duration_ms = started.elapsed().as_millis() as i64;
        let meta = serde_json::json!({ "pageLabel": page.page_label }).to_string();
        let entry = OcrLogEntry {
            transcription_document_id: &page.document_id,
            transcription_segment_id: Some(&page.segment_id),
            provider: &page.provider,
            model: &page.model,
            message: &row.message,
            level: row.level,
            phase: row.phase,
            detail: row.detail.as_deref(),
            detail_kind: row.detail_kind,
            meta: Some(meta),
            usage: row.usage,
            pricing: page.pricing.as_ref(),
            duration_ms: Some(duration_ms),
            attempt_number: Some(ctx.attempt),
            max_attempts: Some(ctx.max_attempts),
        };
        ctx.with_database(|conn| write_ocr_log(conn, &entry))
            .await
            .map_err(|error| JobError::new(ErrorKind::Storage, format!("log OCR: {error}")))
    }
}

/// Da dove arriva l'immagine, detto come nel resto del log.
fn source_label(source: Source) -> &'static str {
    match source {
        Source::Vault => "dal libro scaricato",
        Source::Cache => "dalla cache",
        Source::Network => "scaricata dalla biblioteca",
    }
}

/// I campi variabili di una riga di log, per non ripetere sette argomenti a
/// ogni chiamata.
struct LogRow {
    level: &'static str,
    phase: OcrPhase,
    message: String,
    detail: Option<String>,
    detail_kind: Option<&'static str>,
    usage: Option<crate::llm::provider::TokenUsage>,
}

impl Default for LogRow {
    fn default() -> Self {
        Self {
            level: "info",
            phase: OcrPhase::Start,
            message: String::new(),
            detail: None,
            detail_kind: None,
            usage: None,
        }
    }
}

/// Impostazioni di cache di ogni lettura OCR (#501). Anthropic: cache attiva
/// con durata di 1 ora, perché fra una pagina e l'altra c'è il controllo a vista
/// e possono passare 20-30 minuti; ogni lettura rinnova la durata gratis.
/// OpenAI/DeepSeek non chiedono nulla: la chiave deriva dal blocco cacheable del
/// prompt, quindi è per documento, come nella traduzione. Gemini: la cache
/// esplicita va spenta in modo esplicito, perché senza opzioni il provider la
/// attiva da sé sopra la soglia di token, e fa pagare la conservazione a ore;
/// resta la cache implicita del servizio.
/// L'indirizzo di Ollama passa da `resolve_provider`, non da qui.
pub(crate) fn ocr_provider_options(
    chosen: Option<&ProviderRuntimeConfig>,
) -> ProviderRuntimeConfig {
    let gemini = chosen.and_then(|options| options.gemini.as_ref());
    let anthropic = chosen.and_then(|options| options.anthropic.as_ref());
    ProviderRuntimeConfig {
        ollama: chosen.and_then(|options| options.ollama.clone()),
        openai: chosen.and_then(|options| options.openai.clone()),
        deepseek: chosen.and_then(|options| options.deepseek.clone()),
        gemini: Some(GeminiCacheConfig {
            explicit_caching: Some(false),
            cache_ttl_seconds: None,
            reasoning_effort: gemini.and_then(|config| config.reasoning_effort.clone()),
            temperature: gemini.and_then(|config| config.temperature),
        }),
        deepl: None,
        anthropic: Some(AnthropicConfig {
            temperature: anthropic.and_then(|config| config.temperature),
            enable_caching: Some(true),
            extended_cache_ttl: Some(true),
            reasoning_effort: anthropic.and_then(|config| config.reasoning_effort.clone()),
            max_output_tokens: anthropic.and_then(|config| config.max_output_tokens),
        }),
    }
}

/// Il prompt come lo vedrebbe il modello, per la riga di log: blocchi di
/// sistema nell'ordine in cui partono, poi il messaggio utente. L'immagine non
/// ci entra — nel log ne resta la riga con misura e peso.
fn readable_prompt(prompt: &StructuredPrompt) -> String {
    let mut text = prompt.flatten_system();
    text.push_str("\n\n");
    text.push_str(&prompt.user);
    text
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ocr_calls_enable_the_one_hour_anthropic_cache_and_turn_off_gemini_explicit_cache() {
        let options = ocr_provider_options(None);
        let anthropic = options.anthropic.expect("anthropic options");
        assert_eq!(anthropic.enable_caching, Some(true));
        assert_eq!(anthropic.extended_cache_ttl, Some(true));
        assert_eq!(anthropic.temperature, None);
        assert!(options.openai.is_none());
        assert!(options.deepseek.is_none());
        let gemini = options.gemini.expect("gemini options");
        assert_eq!(gemini.explicit_caching, Some(false));
        assert_eq!(gemini.cache_ttl_seconds, None);
        assert_eq!(gemini.reasoning_effort, None);
        assert_eq!(gemini.temperature, None);
        assert!(options.ollama.is_none());
    }

    #[test]
    fn chosen_parameters_reach_the_call_without_changing_the_cache_rules() {
        let chosen: ProviderRuntimeConfig = serde_json::from_value(serde_json::json!({
            "openai": { "reasoningEffort": "low" },
            "gemini": { "reasoningEffort": "low", "explicitCaching": true },
            "anthropic": { "reasoningEffort": "high", "maxOutputTokens": 64000 }
        }))
        .expect("options");
        let options = ocr_provider_options(Some(&chosen));
        assert_eq!(
            options.openai.and_then(|config| config.reasoning_effort),
            Some("low".to_string())
        );
        let gemini = options.gemini.expect("gemini options");
        assert_eq!(gemini.reasoning_effort.as_deref(), Some("low"));
        let anthropic = options.anthropic.expect("anthropic options");
        assert_eq!(anthropic.reasoning_effort.as_deref(), Some("high"));
        assert_eq!(anthropic.max_output_tokens, Some(64_000));
        assert_eq!(gemini.explicit_caching, Some(false));
    }

    #[test]
    fn a_rate_limit_is_retryable_and_a_bad_key_is_not() {
        assert_eq!(
            classify_provider_error(
                "OpenAI API error (429 Too Many Requests): rate limited — retry shortly"
            ),
            ErrorKind::RateLimited
        );
        assert_eq!(
            classify_provider_error("OpenAI API error (401 Unauthorized): API key not authorized"),
            ErrorKind::Format
        );
        assert!(classify_provider_error(
            "OpenAI API error (429 Too Many Requests): rate limited — retry shortly"
        )
        .is_retryable());
        assert!(
            !classify_provider_error("OpenAI API error (400 Bad Request): bad request")
                .is_retryable()
        );
    }

    #[test]
    fn a_key_without_permission_is_not_retried() {
        assert!(!classify_provider_error(
            "OpenAI API error (403 Forbidden): API key not authorized"
        )
        .is_retryable());
    }

    #[test]
    fn a_provider_outage_and_a_dead_connection_are_both_transport() {
        assert_eq!(
            classify_provider_error(
                "Gemini API error (503 Service Unavailable): provider unavailable"
            ),
            ErrorKind::Transport
        );
        assert_eq!(
            classify_provider_error("error sending request for url (...): connection refused"),
            ErrorKind::Transport
        );
    }

    #[test]
    fn a_paid_reading_that_times_out_is_not_repeated() {
        let kind = classify_provider_error("OpenAI request timed out during request");
        assert_eq!(kind, ErrorKind::TimedOut);
        assert!(!kind.is_retryable());
    }

    #[test]
    fn a_local_reading_that_times_out_is_retried() {
        assert!(classify_provider_error(
            "Ollama timed out during chat request. The model may be too large"
        )
        .is_retryable());
    }

    #[test]
    fn a_declared_retry_after_is_read_back_from_the_message() {
        assert_eq!(
            declared_retry_after(
                "OpenAI API error (429 Too Many Requests): rate limited — retry shortly; retry-after-ms=45000"
            ),
            Some(std::time::Duration::from_millis(45_000))
        );
        assert_eq!(
            declared_retry_after("OpenAI API error (429 Too Many Requests): rate limited"),
            None
        );
    }
}
