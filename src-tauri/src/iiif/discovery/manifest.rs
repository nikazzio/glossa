//! Leggere un manifesto IIIF e ricavarne una scheda.
//!
//! Le biblioteche scrivono gli stessi dati in punti diversi — nel corpo del
//! manifesto, nel suo `metadata`, in una lingua sola o in tre — e qui si
//! riconducono a una forma sola. Serve anche a completare i risultati di una
//! ricerca che non dichiara autore, copertina o titolo.

use reqwest::Client;
use serde_json::Value;

use super::{gallica_refusal, turn_for, DiscoveryResult, Gate, ManifestPreview};

pub(super) fn text(value: Option<&Value>) -> Option<String> {
    match value? {
        Value::String(value) => Some(value.clone()),
        Value::Array(values) => values.iter().find_map(|item| text(Some(item))),
        // Presentation 2: `@value` porta il testo, `@language` solo la sua lingua.
        Value::Object(values) => match values.get("@value") {
            Some(value) => text(Some(value)),
            None => values.values().find_map(|value| text(Some(value))),
        },
        _ => None,
    }
}

/// Un conteggio dichiarato dalla biblioteca. Archive.org lo manda a volte come
/// numero e a volte come stringa, e in qualche record non c'è affatto: in quel
/// caso resta vuoto invece di diventare zero, che vorrebbe dire «nessuna
/// pagina».
pub(super) fn count(value: Option<&Value>) -> Option<usize> {
    match value? {
        Value::Number(number) => number.as_u64().map(|value| value as usize),
        Value::String(text) => text.trim().parse::<usize>().ok(),
        Value::Array(values) => values.iter().find_map(|item| count(Some(item))),
        _ => None,
    }
}

pub(super) fn texts(value: Option<&Value>) -> Vec<String> {
    match value {
        Some(Value::String(value)) => vec![value.clone()],
        // Lo stesso valore può essere tradotto in più lingue: si tiene la prima.
        Some(Value::Array(values)) => {
            let language = values.first().and_then(|item| item.get("@language"));
            values
                .iter()
                .filter(|item| language.is_none() || item.get("@language") == language)
                .filter_map(|item| text(Some(item)))
                .collect()
        }
        // Presentation 3: una mappa per lingua, dove ogni lingua ripete gli
        // stessi valori. Ne basta una.
        Some(Value::Object(languages)) if !languages.contains_key("@value") => {
            texts(languages.values().next())
        }
        _ => Vec::new(),
    }
}

/// Vero se la voce porta quel nome, in una qualunque delle lingue dichiarate.
fn labelled(entry: &Value, key: &str) -> bool {
    fn names(label: &Value, key: &str) -> bool {
        match label {
            Value::String(name) => name.eq_ignore_ascii_case(key),
            Value::Array(items) => items.iter().any(|item| names(item, key)),
            Value::Object(languages) => languages.values().any(|name| names(name, key)),
            _ => false,
        }
    }
    entry.get("label").is_some_and(|label| names(label, key))
}

fn metadata_value(value: &Value, key: &str) -> Option<String> {
    value
        .get("metadata")
        .and_then(Value::as_array)
        .and_then(|entries| {
            entries.iter().find_map(|entry| {
                labelled(entry, key)
                    .then(|| text(entry.get("value")))
                    .flatten()
            })
        })
}

/// Come `metadata_value`, ma per le etichette che il manifesto dichiara con
/// più valori insieme (es. più responsabili, più licenze): il primo valore
/// non basta, e `metadata_value` lo scarterebbe.
fn metadata_values(value: &Value, key: &str) -> Vec<String> {
    value
        .get("metadata")
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .filter(|entry| labelled(entry, key))
        .flat_map(|entry| texts(entry.get("value")))
        .collect()
}

/// La pagina web pensata per un lettore umano (`homepage` nello standard
/// IIIF Presentation API), non il manifesto tecnico.
fn homepage_url(value: &Value) -> Option<String> {
    let homepage = value.get("homepage")?;
    let first = match homepage {
        Value::Array(values) => values.first()?,
        other => other,
    };
    // `id`/`@id` prima: un `homepage` IIIF è un oggetto con più campi
    // (`type`, `format`, `label`...) e `text()` prenderebbe il primo trovato
    // in ordine alfabetico delle chiavi, non necessariamente l'indirizzo.
    first
        .get("id")
        .or_else(|| first.get("@id"))
        .and_then(Value::as_str)
        .map(str::to_string)
        .or_else(|| text(Some(first)))
}

/// La copertina di un'opera: quella dichiarata dal manifesto, e in mancanza
/// quella della sua prima pagina.
///
/// Molte biblioteche non mettono una miniatura in cima al manifesto e la
/// scrivono solo sulle pagine — la Nazionale scozzese è una di queste — e i
/// risultati arrivavano senza copertina pur avendone una a un livello di
/// distanza. Ultimo ripiego: il servizio immagini della prima pagina, a cui si
/// chiede una misura da miniatura.
pub(super) fn thumbnail_url(value: &Value) -> Option<String> {
    value
        .get("thumbnail")
        .and_then(thumbnail_of)
        .or_else(|| {
            first_canvas(value).and_then(|canvas| canvas.get("thumbnail").and_then(thumbnail_of))
        })
        .or_else(|| first_canvas(value).and_then(canvas_image_thumbnail))
}

/// La prima pagina, nelle due versioni del formato: `sequences`/`canvases`
/// nella 2, `items` nella 3.
fn first_canvas(value: &Value) -> Option<&Value> {
    let from_v3 = value
        .get("items")
        .and_then(Value::as_array)
        .and_then(|items| items.first());
    from_v3.or_else(|| {
        value
            .get("sequences")
            .and_then(Value::as_array)
            .and_then(|sequences| sequences.first())
            .and_then(|sequence| sequence.get("canvases"))
            .and_then(Value::as_array)
            .and_then(|canvases| canvases.first())
    })
}

/// Dal servizio immagini della prima pagina a una miniatura: la richiesta è
/// quella dell'Image API, la stessa che il visore usa per le pagine.
fn canvas_image_thumbnail(canvas: &Value) -> Option<String> {
    let service = image_service(canvas)?;
    Some(format!(
        "{}/full/!200,200/0/default.jpg",
        service.trim_end_matches('/')
    ))
}

fn image_service(canvas: &Value) -> Option<String> {
    // IIIF 2: `images[0].resource.service`; IIIF 3: `items[0].items[0].body.service`.
    let v2 = canvas
        .get("images")
        .and_then(Value::as_array)
        .and_then(|images| images.first())
        .and_then(|image| image.get("resource"))
        .and_then(|resource| resource.get("service"));
    let v3 = canvas
        .get("items")
        .and_then(Value::as_array)
        .and_then(|items| items.first())
        .and_then(|page| page.get("items"))
        .and_then(Value::as_array)
        .and_then(|annotations| annotations.first())
        .and_then(|annotation| annotation.get("body"))
        .and_then(|body| body.get("service"));
    let service = v2.or(v3)?;
    let service = match service {
        Value::Array(items) => items.first()?,
        other => other,
    };
    service
        .get("@id")
        .or_else(|| service.get("id"))
        .and_then(Value::as_str)
        .filter(|url| url.starts_with("http"))
        .map(str::to_string)
}

/// L'indirizzo di una miniatura, comunque la biblioteca l'abbia scritta: una
/// stringa, un oggetto con `id` o `@id`, oppure un elenco di oggetti — che è la
/// forma di IIIF 3 e quella che usa Digital Bodleian.
pub(crate) fn thumbnail_of(thumbnail: &Value) -> Option<String> {
    if let Value::Array(items) = thumbnail {
        return items.iter().find_map(thumbnail_of);
    }
    // L'indirizzo prima di tutto: gli altri campi dell'oggetto (`format`,
    // `type`) sono testo anche loro, ma non portano a un'immagine.
    thumbnail
        .get("id")
        .or_else(|| thumbnail.get("@id"))
        .and_then(Value::as_str)
        .map(str::to_string)
        .or_else(|| text(Some(thumbnail)))
        .filter(|url| url.starts_with("http"))
}

pub(super) fn manifest_preview(manifest_url: String, value: Value) -> ManifestPreview {
    // Gallica mette la segnatura in `label` (il campo che lo standard IIIF
    // userebbe per il titolo) e il titolo vero solo dentro `metadata` — non è
    // un caso isolato, va cercato lì per primo e ripiegare su `label`/`title`
    // solo se la biblioteca non dichiara affatto un titolo nei metadati.
    let title = metadata_value(&value, "title")
        .or_else(|| text(value.get("label")))
        .or_else(|| text(value.get("title")))
        .unwrap_or_default();
    let item_count = value
        .get("items")
        .and_then(Value::as_array)
        .map(Vec::len)
        .or_else(|| {
            value
                .get("sequences")
                .and_then(Value::as_array)
                .and_then(|sequences| sequences.first())
                .and_then(|sequence| sequence.get("canvases"))
                .and_then(Value::as_array)
                .map(Vec::len)
        });

    ManifestPreview {
        manifest_url,
        title,
        creator: metadata_value(&value, "creator").or_else(|| metadata_value(&value, "author")),
        date: metadata_value(&value, "date"),
        description: text(value.get("summary")).or_else(|| text(value.get("description"))),
        thumbnail_url: thumbnail_url(&value),
        language: metadata_value(&value, "language"),
        volume: metadata_value(&value, "volume").or_else(|| metadata_value(&value, "part")),
        subjects: texts(value.get("subject")),
        item_count,
        material_type: metadata_value(&value, "type")
            .or_else(|| metadata_value(&value, "format"))
            .or_else(|| metadata_value(&value, "genre"))
            .or_else(|| metadata_value(&value, "object type"))
            .or_else(|| metadata_value(&value, "material type")),
        contributors: {
            let mut found = metadata_values(&value, "contributor");
            found.extend(metadata_values(&value, "contributors"));
            found
        },
        publisher: metadata_value(&value, "publisher"),
        rights: {
            let mut found = metadata_values(&value, "rights");
            found.extend(metadata_values(&value, "license"));
            found
        },
        physical_description: metadata_value(&value, "extent")
            .or_else(|| metadata_value(&value, "physical description")),
        holding_institution: metadata_value(&value, "repository")
            .or_else(|| metadata_value(&value, "holding institution"))
            .or_else(|| metadata_value(&value, "institution")),
        page_url: homepage_url(&value),
    }
}

/// Perché un libro non si è aperto.
///
/// La differenza che conta è fra **non c'è** e **non è arrivato**: un libro che
/// la biblioteca dichiara di non avere non comparirà mai, e dirlo è
/// un'informazione; una risposta che non arriva oggi può arrivare domani, e
/// spacciarla per assenza sarebbe una bugia che resta scritta.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum ManifestFailure {
    /// La biblioteca ha risposto che quel libro non c'è.
    Missing,
    /// Non si sa: rete, attesa scaduta, servizio fermo, risposta illeggibile.
    Unknown,
}

pub(crate) async fn resolve_manifest(
    client: &Client,
    manifest_url: String,
    gate: Option<&Gate<'_>>,
) -> Result<ManifestPreview, String> {
    read_manifest(client, manifest_url, gate)
        .await
        .map_err(|(reason, _)| reason)
}

/// Come `resolve_manifest`, ma dice anche **perché** non è riuscito: serve a
/// chi deve decidere se segnare un risultato come non apribile.
pub(crate) async fn read_manifest(
    client: &Client,
    manifest_url: String,
    gate: Option<&Gate<'_>>,
) -> Result<ManifestPreview, (String, ManifestFailure)> {
    let _turn = turn_for(gate, &manifest_url)
        .await
        .map_err(|reason| (reason, ManifestFailure::Unknown))?;
    let response = client
        .get(&manifest_url)
        // Alcuni servizi, senza questa richiesta, mandano una pagina HTML.
        .header(reqwest::header::ACCEPT, "application/json")
        .send()
        .await
        .map_err(|_error| {
            log::warn!("discovery manifest request failed");
            (
                crate::iiif::search::MANIFEST_UNREACHABLE.to_string(),
                ManifestFailure::Unknown,
            )
        })?;
    if let Some(reason) = gallica_refusal(gate, &manifest_url, &response).await {
        return Err((reason, ManifestFailure::Unknown));
    }
    let response = response.error_for_status().map_err(|error| {
        log::warn!(
            "discovery manifest response failed status={:?}",
            error.status()
        );
        // Solo un rifiuto definitivo dice che il libro non c'è. Un 429 o un
        // guasto del servizio riguardano oggi, non l'opera.
        let missing = matches!(
            error.status().map(|status| status.as_u16()),
            Some(404 | 410)
        );
        (
            crate::iiif::search::MANIFEST_UNREADABLE.to_string(),
            if missing {
                ManifestFailure::Missing
            } else {
                ManifestFailure::Unknown
            },
        )
    })?;
    let value = response.json::<Value>().await.map_err(|_error| {
        log::warn!("discovery manifest parse failed");
        (
            crate::iiif::search::MANIFEST_INVALID.to_string(),
            // Una risposta illeggibile non è un libro assente: spesso è una
            // pagina di errore o di verifica al posto del manifesto.
            ManifestFailure::Unknown,
        )
    })?;

    Ok(manifest_preview(manifest_url, value))
}

/// Completa un risultato di ricerca leggendo il suo manifesto, per le
/// biblioteche la cui pagina di ricerca non porta già autore, data e lingua
/// (una pagina scarsa come quella della Vaticana, non un servizio come l'SRU
/// di Gallica che li dà da sé). Uguale per qualunque biblioteca: chi ha già
/// tutto non fa nessuna richiesta in più, chi ha solo titolo e copertina
/// prende il resto dal manifesto che comunque cerca per aprire l'opera.
///
/// Un manifesto che non si legge lascia il risultato come stava: un libro
/// scomparso non deve rompere la ricerca degli altri diciannove.
async fn enrich_from_manifest(
    client: &Client,
    gate: Option<&Gate<'_>>,
    result: DiscoveryResult,
) -> DiscoveryResult {
    // Si va a leggere il manifesto solo se manca qualcosa che lui può dare.
    // Una copertina assente è il caso più visibile: senza, la riga del
    // catalogo resta con il segnaposto anche dopo aver aggiunto l'opera. Un
    // titolo uguale all'identificativo è l'altro: vuol dire che la pagina dei
    // risultati non lo dichiarava, e mostrare un numero al posto del nome
    // dell'opera rende l'elenco illeggibile.
    let titled = result.title != result.id;
    if result.creator.is_some() && result.thumbnail_url.is_some() && titled {
        return result;
    }
    let preview = match read_manifest(client, result.manifest_url.clone(), gate).await {
        Ok(preview) => preview,
        Err((error, failure)) => {
            log::warn!(
                "discovery enrichment skipped id={} manifest={} error={error}",
                result.id,
                result.manifest_url
            );
            return DiscoveryResult {
                openable: match failure {
                    ManifestFailure::Missing => Some(false),
                    ManifestFailure::Unknown => result.openable,
                },
                ..result
            };
        }
    };
    DiscoveryResult {
        // Il manifesto è stato letto: quel libro si apre, e la riga non ha più
        // bisogno di essere controllata.
        openable: Some(true),
        title: if titled { result.title } else { preview.title },
        creator: result.creator.or(preview.creator),
        thumbnail_url: result.thumbnail_url.or(preview.thumbnail_url),
        date: result.date.or(preview.date),
        language: result.language.or(preview.language),
        volume: result.volume.or(preview.volume),
        item_count: result.item_count.or(preview.item_count),
        subjects: if result.subjects.is_empty() {
            preview.subjects
        } else {
            result.subjects
        },
        ..result
    }
}

/// Quanti manifesti si leggono insieme mentre si completano i risultati.
///
/// Uno per volta, una pagina di venti risultati scarni diventava venti
/// richieste in fila — e su una biblioteca lenta venti attese, con la ricerca
/// che sembrava piantata. Quattro insieme è un compromesso: la cortesia verso
/// il singolo servizio la impone comunque il suo profilo di rete, che sta più
/// in basso e non viene scavalcato da qui.
const ENRICHMENT_AT_ONCE: usize = 4;

pub(super) async fn enrich_results(
    client: &Client,
    gate: Option<&Gate<'_>>,
    results: Vec<DiscoveryResult>,
) -> Vec<DiscoveryResult> {
    // Sempre quattro letture in corso, nell'ordine dei risultati: a blocchi
    // fissi ogni blocco aspettava il suo manifesto più lento.
    use futures_util::StreamExt;
    futures_util::stream::iter(results)
        .map(|result| enrich_from_manifest(client, gate, result))
        .buffered(ENRICHMENT_AT_ONCE)
        .collect()
        .await
}

#[cfg(test)]
mod tests {
    use super::super::super::find_provider;
    use super::super::tests::search;
    use super::super::SearchEndpoints;
    use super::*;
    use reqwest::Client;

    use wiremock::{
        matchers::{method, path, query_param},
        Mock, MockServer, ResponseTemplate,
    };

    /// La forma dei manifesti di Gallica: etichette bilingui, valori ripetuti in
    /// ogni lingua, copertina con formato e servizio.
    #[test]
    fn a_gallica_manifest_gives_its_record_whatever_the_label_language() {
        let preview = manifest_preview(
            "https://example.org/m".into(),
            serde_json::json!({
                "label": { "fr": ["BnF, R-25503"] },
                "homepage": [{ "id": "https://gallica.bnf.fr/ark:/12148/bpt6k8704172c", "type": "Text" }],
                "thumbnail": [{
                    "id": "https://openapi.bnf.fr/image/f7/full/,120/0/default.webp",
                    "type": "Image", "format": "image/webp",
                    "service": [{ "id": "https://openapi.bnf.fr/image/f7", "type": "ImageService3" }]
                }],
                "metadata": [
                    { "label": { "fr": ["Titre"], "en": ["Title"] }, "value": { "fr": ["Le guidon des capitaines"] } },
                    { "label": { "en": ["Auteur"], "fr": ["Creator"] }, "value": { "fr": ["Cavalcabo", "Patenostrier"] } },
                    { "label": { "fr": ["Contributeur"], "en": ["Contributor"] }, "value": { "fr": ["Villamont", "Altro"] } },
                    { "label": { "fr": ["Date"], "en": ["Date"] }, "value": { "fr": ["1609"] } }
                ],
                "items": [{}, {}]
            }),
        );

        assert_eq!(preview.title, "Le guidon des capitaines");
        assert_eq!(preview.creator.as_deref(), Some("Cavalcabo"));
        assert_eq!(preview.contributors, vec!["Villamont", "Altro"]);
        assert_eq!(preview.date.as_deref(), Some("1609"));
        assert_eq!(preview.item_count, Some(2));
        assert_eq!(
            preview.thumbnail_url.as_deref(),
            Some("https://openapi.bnf.fr/image/f7/full/,120/0/default.webp")
        );
        assert_eq!(
            preview.page_url.as_deref(),
            Some("https://gallica.bnf.fr/ark:/12148/bpt6k8704172c")
        );
    }

    /// La forma di Monaco: etichette e valori tradotti con `@language`/`@value`.
    #[test]
    fn a_translated_value_gives_its_text_and_not_its_language_code() {
        let preview = manifest_preview(
            "https://example.org/m".into(),
            serde_json::json!({
                "label": "Psalter",
                "metadata": [
                    { "label": [{ "@language": "en", "@value": "Language" }, { "@language": "de", "@value": "Sprache" }],
                      "value": [{ "@language": "en", "@value": "Latin" }, { "@language": "de", "@value": "Latein" }] },
                    { "label": [{ "@language": "en", "@value": "Contributor" }],
                      "value": [{ "@language": "en", "@value": "Monk" }, { "@language": "de", "@value": "Mönch" }] }
                ]
            }),
        );

        assert_eq!(preview.language.as_deref(), Some("Latin"));
        assert_eq!(preview.contributors, vec!["Monk"]);
    }

    #[test]
    fn the_cover_falls_back_to_the_first_page_when_the_manifest_has_none() {
        // La Nazionale scozzese scrive la miniatura solo sulle pagine: senza
        // ripiego i suoi risultati arrivavano tutti senza copertina.
        let manifest = serde_json::json!({
            "@type": "sc:Manifest",
            "sequences": [{ "canvases": [{
                "thumbnail": { "@id": "https://deriv.nls.uk/dcn4/1341/6737/134167371.4.jpg" }
            }]}]
        });
        assert_eq!(
            super::thumbnail_url(&manifest).as_deref(),
            Some("https://deriv.nls.uk/dcn4/1341/6737/134167371.4.jpg")
        );
    }

    #[test]
    fn without_any_thumbnail_the_cover_is_asked_to_the_image_service() {
        let manifest = serde_json::json!({
            "@type": "sc:Manifest",
            "sequences": [{ "canvases": [{
                "images": [{ "resource": { "service": {
                    "@id": "https://dg-view.nls.uk/iiif/2/1341%2F6737%2F134167371.5"
                }}}]
            }]}]
        });
        assert_eq!(
            super::thumbnail_url(&manifest).as_deref(),
            Some("https://dg-view.nls.uk/iiif/2/1341%2F6737%2F134167371.5/full/!200,200/0/default.jpg")
        );
    }

    #[test]
    fn the_manifest_cover_still_comes_first() {
        let manifest = serde_json::json!({
            "thumbnail": "https://example.org/copertina.jpg",
            "sequences": [{ "canvases": [{
                "thumbnail": { "@id": "https://example.org/pagina.jpg" }
            }]}]
        });
        assert_eq!(
            super::thumbnail_url(&manifest).as_deref(),
            Some("https://example.org/copertina.jpg")
        );
    }

    #[tokio::test]
    async fn direct_manifest_returns_normalized_preview() {
        let server = MockServer::start().await;
        Mock::given(method("GET"))
            .and(path("/manifest.json"))
            .respond_with(ResponseTemplate::new(200).set_body_json(
                serde_json::json!({"label": {"en": ["Book of Hours"]}, "items": [{}, {}]}),
            ))
            .mount(&server)
            .await;
        let provider = find_provider("generic").expect("provider exists");

        let preview = super::super::open_recognized(
            &Client::new(),
            provider,
            &format!("{}/manifest.json", server.uri()),
            None,
        )
        .await
        .expect("manifest resolves");

        assert_eq!(preview.title, "Book of Hours");
    }

    #[test]
    fn manifest_without_title_leaves_localized_fallback_to_frontend() {
        let preview = manifest_preview(
            "https://example.test/manifest.json".to_string(),
            serde_json::json!({"items": []}),
        );

        assert!(preview.title.is_empty());
    }

    #[test]
    fn manifest_preview_prefers_the_metadata_title_over_a_label_that_is_really_a_shelfmark() {
        // Verificato su un manifesto vero di Gallica: `label` è la segnatura
        // ("BnF, département Littérature et art, V-22944"), il titolo vero
        // sta solo dentro `metadata` con etichetta "Title".
        let preview = manifest_preview(
            "https://openapi.bnf.fr/presentation/iiif/gallica/1.0.0/presentation/v3/ark:/12148/bpt6k3282120/manifest.json".to_string(),
            serde_json::json!({
                "label": "BnF, département Littérature et art, V-22944",
                "metadata": [
                    {"label": "Shelfmark", "value": "Bibliothèque nationale de France, département Littérature et art, V-22944"},
                    {"label": "Title", "value": "Le guidon des capitaines"},
                ],
            }),
        );

        assert_eq!(preview.title, "Le guidon des capitaines");
    }

    #[test]
    fn manifest_preview_reads_source_metadata_when_the_manifest_declares_it() {
        let preview = manifest_preview(
            "https://example.test/manifest.json".to_string(),
            serde_json::json!({
                "label": "Book of Hours",
                "metadata": [
                    {"label": "Contributor", "value": ["Jane Editor", "John Translator"]},
                    {"label": "Publisher", "value": "Example Press"},
                    {"label": "Rights", "value": "CC BY 4.0"},
                    {"label": "Extent", "value": "120 folios"},
                    {"label": "Repository", "value": "Example Library, MS 42"},
                ],
                "homepage": [{"id": "https://example.test/read/42", "type": "Text"}],
            }),
        );

        assert_eq!(preview.contributors, vec!["Jane Editor", "John Translator"]);
        assert_eq!(preview.publisher.as_deref(), Some("Example Press"));
        assert_eq!(preview.rights, vec!["CC BY 4.0"]);
        assert_eq!(preview.physical_description.as_deref(), Some("120 folios"));
        assert_eq!(
            preview.holding_institution.as_deref(),
            Some("Example Library, MS 42")
        );
        assert_eq!(
            preview.page_url.as_deref(),
            Some("https://example.test/read/42")
        );
    }

    #[test]
    fn manifest_preview_without_declared_metadata_leaves_the_new_fields_empty() {
        let preview = manifest_preview(
            "https://example.test/manifest.json".to_string(),
            serde_json::json!({"label": "Bare Manifest"}),
        );

        assert!(preview.contributors.is_empty());
        assert!(preview.publisher.is_none());
        assert!(preview.rights.is_empty());
        assert!(preview.physical_description.is_none());
        assert!(preview.holding_institution.is_none());
        assert!(preview.page_url.is_none());
    }

    #[test]
    fn homepage_url_reads_the_id_not_another_field_that_sorts_first() {
        // `format` viene prima di `id` in ordine alfabetico: se si leggesse il
        // primo valore testuale trovato invece di cercare `id` di proposito,
        // qui si prenderebbe "text/html" invece dell'indirizzo vero.
        let preview = manifest_preview(
            "https://example.test/manifest.json".to_string(),
            serde_json::json!({
                "label": "Book of Hours",
                "homepage": [{"format": "text/html", "id": "https://example.test/read/42"}],
            }),
        );

        assert_eq!(
            preview.page_url.as_deref(),
            Some("https://example.test/read/42")
        );
    }

    #[tokio::test]
    async fn europeana_keeps_only_results_that_declare_a_manifest() {
        let server = MockServer::start().await;
        Mock::given(method("GET"))
            .and(path("/search.json"))
            .and(query_param("wskey", "chiave-di-prova"))
            .respond_with(ResponseTemplate::new(200).set_body_json(serde_json::json!({
                "totalResults": 2,
                "items": [
                    {
                        "id": "/9200518/ark__12148_bpt6k1512245f",
                        "title": ["Divina commedia"],
                        "dataProvider": ["Bibliothèque nationale de France"],
                        "edmPreview": ["https://api.europeana.eu/thumbnail/x.jpg"],
                        "dctermsIsReferencedBy": ["https://iiif.europeana.eu/presentation/9200518/ark__12148_bpt6k1512245f/manifest"],
                    },
                    {"title": ["Senza identificativo"]},
                ]
            })))
            .mount(&server)
            .await;

        let outcome = search(
            find_provider("europeana").expect("provider exists"),
            "dante",
            &SearchEndpoints {
                europeana_search: format!("{}/search.json", server.uri()),
                europeana_key: Some("chiave-di-prova".to_string()),
                ..SearchEndpoints::default()
            },
            1,
        )
        .await
        .expect("search resolves");

        assert_eq!(outcome.results.len(), 1);
        // Chi conserva l'originale non è chi ha risposto alla ricerca.
        assert_eq!(
            outcome.results[0].holding_institution.as_deref(),
            Some("Bibliothèque nationale de France")
        );
    }

    /// Un risultato appena arrivato dalla ricerca: senza copertina, quindi da
    /// completare leggendo il manifesto.
    fn bare_result(manifest_url: String) -> DiscoveryResult {
        DiscoveryResult {
            id: "libro-1".to_string(),
            title: "Confessiones".to_string(),
            creator: None,
            date: None,
            description: None,
            thumbnail_url: None,
            media_type: None,
            collection: None,
            language: None,
            volume: None,
            subjects: Vec::new(),
            item_count: None,
            manifest_url,
            contributors: Vec::new(),
            publisher: None,
            rights: Vec::new(),
            physical_description: None,
            holding_institution: None,
            catalog_url: None,
            page_url: None,
            raw: std::collections::BTreeMap::new(),
            match_hints: Vec::new(),
            openable: None,
        }
    }

    #[tokio::test]
    async fn a_work_the_library_says_it_does_not_have_is_marked_not_dropped() {
        let server = MockServer::start().await;
        Mock::given(method("GET"))
            .and(path("/missing/manifest.json"))
            .respond_with(ResponseTemplate::new(404))
            .mount(&server)
            .await;

        let enriched = enrich_from_manifest(
            &Client::new(),
            None,
            bare_result(format!("{}/missing/manifest.json", server.uri())),
        )
        .await;

        assert_eq!(enriched.openable, Some(false));
        // La scheda resta: il catalogo la descrive, manca la riproduzione.
        assert_eq!(enriched.title, "Confessiones");
    }

    #[tokio::test]
    async fn a_service_that_is_down_says_nothing_about_the_work() {
        let server = MockServer::start().await;
        Mock::given(method("GET"))
            .and(path("/busy/manifest.json"))
            .respond_with(ResponseTemplate::new(503))
            .mount(&server)
            .await;

        let enriched = enrich_from_manifest(
            &Client::new(),
            None,
            bare_result(format!("{}/busy/manifest.json", server.uri())),
        )
        .await;

        assert_eq!(enriched.openable, None);
    }

    #[tokio::test]
    async fn a_manifest_that_opens_needs_no_further_check() {
        let server = MockServer::start().await;
        Mock::given(method("GET"))
            .and(path("/good/manifest.json"))
            .respond_with(
                ResponseTemplate::new(200)
                    .set_body_json(serde_json::json!({"label": "Confessiones", "items": [{}]})),
            )
            .mount(&server)
            .await;

        let enriched = enrich_from_manifest(
            &Client::new(),
            None,
            bare_result(format!("{}/good/manifest.json", server.uri())),
        )
        .await;

        assert_eq!(enriched.openable, Some(true));
    }
}
