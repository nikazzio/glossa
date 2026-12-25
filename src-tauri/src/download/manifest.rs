//! Lettura del manifesto IIIF.
//!
//! Si rispetta lo standard, non lo si reinterpreta: l'ordine delle
//! pagine è quello dichiarato dal manifesto, l'etichetta è quella dichiarata, e
//! le immagini si chiedono al servizio con i parametri della Image API invece
//! di indovinare indirizzi.

use serde_json::Value;

use crate::jobs::{ErrorKind, JobError};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Page {
    /// Posizione nella sequenza dichiarata: è questa a ordinare, non
    /// l'etichetta, che può essere `12r`, `[iv]` o mancare.
    pub index: u32,
    /// Etichetta della biblioteca, da mostrare così com'è.
    pub label: Option<String>,
    /// Radice del servizio immagini, senza parametri.
    pub image_service: String,
    /// Dimensioni dell'originale dichiarate dal canvas. Le pagine di uno stesso
    /// libro **non** hanno tutte la stessa dimensione, ed è da queste che si
    /// calcola la misura da chiedere per ognuna.
    pub size: Option<(u32, u32)>,
    /// Identificativo del canvas dichiarato dal manifesto (`id` in
    /// Presentation 3, `@id` in 2.1). È il riferimento stabile della pagina
    /// logica: una futura trascrizione punta a questo, non a un file.
    pub canvas_id: Option<String>,
    /// La miniatura **dichiarata dalla biblioteca** per questa pagina.
    ///
    /// Quando c'è vale più di una costruita da noi: è già pronta sul loro
    /// server, mentre chiedere al servizio immagini una misura piccola fa
    /// ricavare l'immagine al momento — su alcune biblioteche costa quanto la
    /// pagina intera.
    pub thumbnail: Option<String>,
    /// Misure che il servizio immagini include già nel manifesto. Quando ci
    /// sono, il visore può usarle senza aspettare una seconda richiesta.
    pub ready_sizes: Vec<(u32, u32)>,
}

/// Una rappresentazione alternativa dell'opera dichiarata dal manifesto: lo
/// stesso libro servito in un'altra forma — quasi sempre un documento unico.
///
/// Sta nello standard sia in Presentation 3 sia in 2.1, con lo stesso nome
/// (`rendering`) e due sole differenze di forma: l'identificativo (`id` contro
/// `@id`) e l'etichetta (mappa per lingua contro stringa).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Rendering {
    pub url: String,
    /// Il tipo dichiarato dalla biblioteca, quando lo dichiara.
    pub format: Option<String>,
    pub label: Option<String>,
}

impl Rendering {
    /// Vero quando questa rappresentazione è un PDF.
    ///
    /// Il tipo dichiarato vale più dell'indirizzo; quando manca — e capita —
    /// si guarda come finisce l'indirizzo, che è l'unico altro indizio che la
    /// biblioteca ha dato.
    pub fn is_pdf(&self) -> bool {
        match self.format.as_deref() {
            Some(format) => format.trim().eq_ignore_ascii_case("application/pdf"),
            None => {
                let path = self.url.split(['?', '#']).next().unwrap_or(&self.url);
                path.to_ascii_lowercase().ends_with(".pdf")
            }
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Manifest {
    pub pages: Vec<Page>,
    /// Collegamento umano all'originale, quando il manifesto lo dichiara.
    pub homepage: Option<String>,
    /// Licenza e attribuzione: materiale d'archivio senza attribuzione è un
    /// problema, non un dettaglio.
    pub rights: Option<String>,
    pub attribution: Option<String>,
    /// Le rappresentazioni alternative dichiarate dal manifesto: il documento
    /// unico, quando c'è, sta qui.
    pub renderings: Vec<Rendering>,
    /// Manifesto nella vecchia Presentation 2.1. Cambia il nome della
    /// dimensione piena: `max` esiste solo dalla Image API 3.0, prima si
    /// chiamava `full` e chiederlo alla vecchia maniera fa rispondere 400.
    pub presentation2: bool,
}

pub fn parse(bytes: &[u8]) -> Result<Manifest, JobError> {
    let root: Value = serde_json::from_slice(bytes).map_err(|error| {
        JobError::new(ErrorKind::Format, format!("manifesto illeggibile: {error}"))
    })?;

    let presentation2 = root.get("items").is_none();
    let pages = if presentation2 {
        parse_presentation_2(&root)
    } else {
        parse_presentation_3(&root)
    };

    if pages.is_empty() {
        return Err(JobError::new(
            ErrorKind::Format,
            "il manifesto non dichiara nessuna pagina".to_string(),
        ));
    }

    Ok(Manifest {
        pages,
        homepage: first_id(root.get("homepage")),
        rights: root
            .get("rights")
            .and_then(Value::as_str)
            .map(str::to_string),
        attribution: attribution_of(&root),
        renderings: renderings_of(&root),
        presentation2,
    })
}

/// I canvas della sequenza presentata dalla biblioteca, anche quando le
/// immagini sono file diretti o il canvas non ha un servizio scaricabile.
fn canvases(root: &Value) -> Option<&Vec<Value>> {
    root.get("items")
        .or_else(|| root.pointer("/sequences/0/canvases"))?
        .as_array()
}

pub(crate) fn canvas_labels(bytes: &[u8]) -> Option<Vec<Option<String>>> {
    let root: Value = serde_json::from_slice(bytes).ok()?;
    let (type_key, manifest_type, canvas_type, id_key) = if root.get("items").is_some() {
        ("type", "Manifest", "Canvas", "id")
    } else {
        ("@type", "sc:Manifest", "sc:Canvas", "@id")
    };
    let valid_type = |resource: &Value, expected: &str| match resource.get(type_key) {
        Some(kind) => kind.as_str() == Some(expected),
        None => type_key == "@type",
    };
    if !valid_type(&root, manifest_type) {
        return None;
    }
    let canvases = canvases(&root)?;
    if canvases.is_empty()
        || canvases.iter().any(|canvas| {
            canvas.get(id_key).and_then(Value::as_str).is_none() || !valid_type(canvas, canvas_type)
        })
    {
        return None;
    }
    Some(
        canvases
            .iter()
            .map(|canvas| label_of(canvas.get("label")))
            .collect(),
    )
}

/// Presentation 3.0: `items` di Canvas, ognuno con la sua pittura.
fn parse_presentation_3(root: &Value) -> Vec<Page> {
    canvases(root)
        .map(|canvases| {
            canvases
                .iter()
                .enumerate()
                .filter_map(|(position, canvas)| {
                    let body = canvas
                        .get("items")?
                        .as_array()?
                        .first()?
                        .get("items")?
                        .as_array()?
                        .first()?
                        .get("body")?;
                    Some(Page {
                        index: position as u32 + 1,
                        label: label_of(canvas.get("label")),
                        image_service: service_of(body)?,
                        size: canvas_size(canvas),
                        canvas_id: id_of(canvas),
                        thumbnail: thumbnail_of(canvas),
                        ready_sizes: ready_sizes_of(body),
                    })
                })
                .collect()
        })
        .unwrap_or_default()
}

/// Presentation 2.1: molte biblioteche non hanno ancora migrato, e ignorarle
/// vorrebbe dire non scaricare da loro.
fn parse_presentation_2(root: &Value) -> Vec<Page> {
    canvases(root)
        .map(|canvases| {
            canvases
                .iter()
                .enumerate()
                .filter_map(|(position, canvas)| {
                    let resource = canvas.get("images")?.as_array()?.first()?.get("resource")?;
                    Some(Page {
                        index: position as u32 + 1,
                        label: label_of(canvas.get("label")),
                        image_service: service_of(resource)?,
                        // In 2.1 le dimensioni stanno sulla risorsa quando il
                        // canvas non le dichiara.
                        size: canvas_size(canvas).or_else(|| canvas_size(resource)),
                        canvas_id: id_of(canvas),
                        thumbnail: thumbnail_of(canvas).or_else(|| thumbnail_of(resource)),
                        ready_sizes: ready_sizes_of(resource),
                    })
                })
                .collect()
        })
        .unwrap_or_default()
}

/// Le rappresentazioni alternative dichiarate a livello di manifesto.
///
/// Solo quelle del manifesto: un `rendering` dichiarato su un canvas riguarda
/// quella pagina, non l'opera, e confonderli farebbe passare per «il libro in
/// PDF» il PDF di una carta sola.
fn renderings_of(root: &Value) -> Vec<Rendering> {
    // In Presentation 2.1 quasi nessuna biblioteca dichiara le rappresentazioni
    // sulla radice: stanno sulla sequenza, che è l'oggetto che rappresenta «il
    // libro intero» in quella versione dello standard (Wellcome, e-codices e
    // altre fanno così). Guardare solo la radice le perdeva tutte.
    let mut declared = entries_of(root.get("rendering"));
    for sequence in root
        .get("sequences")
        .and_then(Value::as_array)
        .map(Vec::as_slice)
        .unwrap_or_default()
    {
        declared.extend(entries_of(sequence.get("rendering")));
    }
    declared
        .iter()
        .filter_map(|entry| {
            Some(Rendering {
                url: id_of(entry)?,
                format: entry
                    .get("format")
                    .and_then(Value::as_str)
                    .map(str::to_string),
                label: label_of(entry.get("label")),
            })
        })
        .collect()
}

/// Un valore che lo standard ammette singolo o in elenco, sempre come elenco.
fn entries_of(value: Option<&Value>) -> Vec<Value> {
    match value {
        Some(Value::Array(entries)) => entries.clone(),
        Some(single) => vec![single.clone()],
        None => Vec::new(),
    }
}

/// La radice del servizio immagini.
///
/// Restituisce il servizio immagini, non l'indirizzo di una singola immagine.
fn service_of(body: &Value) -> Option<String> {
    service_entry(body)
        .and_then(id_of)
        .map(|id| id.trim_end_matches('/').to_string())
}

fn service_entry(body: &Value) -> Option<&Value> {
    match body.get("service")? {
        Value::Array(entries) => entries.first(),
        single => Some(single),
    }
}

fn ready_sizes_of(body: &Value) -> Vec<(u32, u32)> {
    service_entry(body)
        .and_then(|service| service.get("sizes"))
        .and_then(Value::as_array)
        .map(|sizes| sizes.iter().filter_map(canvas_size).collect())
        .unwrap_or_default()
}

/// La miniatura dichiarata, in una qualsiasi delle forme che lo standard
/// ammette: un indirizzo, un oggetto, o un elenco di cui vale il primo.
fn thumbnail_of(canvas: &Value) -> Option<String> {
    let declared = match canvas.get("thumbnail")? {
        Value::Array(entries) => entries.first()?,
        other => other,
    };
    match declared {
        Value::String(url) => Some(url.clone()),
        object => id_of(object),
    }
}

/// Dimensioni dell'originale dichiarate dal canvas.
fn canvas_size(canvas: &Value) -> Option<(u32, u32)> {
    let width = canvas.get("width")?.as_u64()? as u32;
    let height = canvas.get("height")?.as_u64()? as u32;
    (width > 0 && height > 0).then_some((width, height))
}

fn id_of(value: &Value) -> Option<String> {
    value
        .get("id")
        .or_else(|| value.get("@id"))
        .and_then(Value::as_str)
        .map(str::to_string)
}

fn first_id(value: Option<&Value>) -> Option<String> {
    match value? {
        Value::Array(entries) => entries.first().and_then(id_of),
        single => id_of(single),
    }
}

/// L'etichetta in Presentation 3 è una mappa per lingua; in 2.x una stringa.
fn label_of(value: Option<&Value>) -> Option<String> {
    match value? {
        Value::String(text) => Some(text.clone()),
        Value::Object(map) => map
            .values()
            .find_map(|entry| entry.as_array()?.first()?.as_str().map(str::to_string)),
        Value::Array(entries) => entries.first()?.as_str().map(str::to_string),
        _ => None,
    }
}

fn attribution_of(root: &Value) -> Option<String> {
    if let Some(statement) = root.get("requiredStatement") {
        return label_of(statement.get("value"));
    }
    root.get("attribution")
        .and_then(Value::as_str)
        .map(str::to_string)
}

/// Indirizzo di una pagina secondo la Image API: `/full/<size>/0/default.jpg`.
///
/// `size_token` è la misura calcolata per **questa** pagina (`sizing::token_for`),
/// che varia di pagina in pagina e non è il nome della cartella: quello lo dà il
/// tetto.
pub fn image_url(image_service: &str, size_token: &str) -> String {
    format!("{image_service}/full/{size_token}/0/default.jpg")
}

#[cfg(test)]
mod tests {
    use super::*;

    const PRESENTATION_3: &str = r#"{
      "id": "https://example.org/manifest",
      "rights": "http://rightsstatements.org/vocab/InC/1.0/",
      "requiredStatement": { "value": { "it": ["Biblioteca di prova"] } },
      "homepage": [{ "id": "https://example.org/opera" }],
      "items": [
        { "label": { "it": ["12r"] }, "width": 2816, "height": 4240,
          "items": [{ "items": [{ "body": { "id": "https://img/1/full/max/0/default.jpg",
                                            "service": [{ "id": "https://img/1",
                                                          "profile": "level2" }] } }] }] },
        { "label": { "none": ["[iv]"] },
          "items": [{ "items": [{ "body": { "service": { "id": "https://img/2/" } } }] }] }
      ]
    }"#;

    const PRESENTATION_2: &str = r#"{
      "@id": "https://example.org/manifest",
      "attribution": "Biblioteca di prova",
      "sequences": [{ "canvases": [
        { "label": "1r", "width": 1275, "height": 1650,
          "images": [{ "resource": { "@id": "https://img/a/full/full/0/default.jpg",
                                     "service": { "@id": "https://img/a",
                                                  "profile": "http://iiif.io/api/image/2/level1.json" } } }] }
      ]}]
    }"#;

    /// Presentation 3 che dichiara il libro anche come documento unico, come
    /// fanno le biblioteche che lo offrono: `rendering` a livello di manifesto.
    const PRESENTATION_3_WITH_PDF: &str = r#"{
      "id": "https://example.org/manifest",
      "rendering": [
        { "id": "https://example.org/opera.pdf", "type": "Text",
          "label": { "it": ["Volume completo in PDF"] }, "format": "application/pdf" },
        { "id": "https://example.org/opera.txt", "type": "Text", "format": "text/plain" }
      ],
      "items": [
        { "label": { "it": ["1r"] }, "width": 2816, "height": 4240,
          "items": [{ "items": [{ "body": { "service": [{ "id": "https://img/1" }] } }] }] }
      ]
    }"#;

    #[test]
    fn the_document_declared_by_the_manifest_is_read() {
        let manifest = parse(PRESENTATION_3_WITH_PDF.as_bytes()).unwrap();

        assert_eq!(manifest.renderings.len(), 2);
        let document = manifest
            .renderings
            .iter()
            .find(|rendering| rendering.is_pdf())
            .expect("il manifesto dichiara un PDF");
        assert_eq!(document.url, "https://example.org/opera.pdf");
        assert_eq!(document.label.as_deref(), Some("Volume completo in PDF"));
    }

    #[test]
    fn a_manifest_without_alternatives_declares_none() {
        assert!(parse(PRESENTATION_3.as_bytes())
            .unwrap()
            .renderings
            .is_empty());
        assert!(parse(PRESENTATION_2.as_bytes())
            .unwrap()
            .renderings
            .is_empty());
    }

    #[test]
    fn a_rendering_without_a_declared_type_is_judged_by_its_address() {
        let by_address = Rendering {
            url: "https://example.org/opera.pdf?dl=1".to_string(),
            format: None,
            label: None,
        };
        assert!(by_address.is_pdf());
        let other = Rendering {
            url: "https://example.org/opera.zip".to_string(),
            format: None,
            label: None,
        };
        assert!(!other.is_pdf());
        // Il tipo dichiarato vale più dell'indirizzo: un servizio che serve il
        // PDF da un indirizzo senza estensione resta un PDF.
        let by_format = Rendering {
            url: "https://example.org/download/12345".to_string(),
            format: Some("application/pdf".to_string()),
            label: None,
        };
        assert!(by_format.is_pdf());
    }

    /// Quasi tutte le biblioteche in Presentation 2.1 dichiarano il documento
    /// sulla **sequenza**, non sulla radice: è la forma di Wellcome, ed era il
    /// motivo per cui un PDF che esiste risultava inesistente.
    #[test]
    fn presentation_2_declares_the_document_on_the_sequence() {
        let body = r#"{
          "@id": "https://example.org/manifest",
          "sequences": [{
            "rendering": [
              { "@id": "https://example.org/opera.pdf", "label": "View as PDF",
                "format": "application/pdf" },
              { "@id": "https://example.org/opera.txt", "label": "View raw text",
                "format": "text/plain" }
            ],
            "canvases": [
              { "label": "1r", "width": 1275, "height": 1650,
                "images": [{ "resource": { "service": { "@id": "https://img/a" } } }] }
            ]
          }]
        }"#;

        let manifest = parse(body.as_bytes()).unwrap();
        assert_eq!(manifest.renderings.len(), 2);
        let document = manifest
            .renderings
            .iter()
            .find(|rendering| rendering.is_pdf())
            .expect("il PDF dichiarato dalla sequenza");
        assert_eq!(document.url, "https://example.org/opera.pdf");
    }

    /// In 2.1 `rendering` è lo stesso, con `@id` e l'etichetta come stringa.
    #[test]
    fn presentation_2_declares_the_document_the_same_way() {
        let body = r#"{
          "@id": "https://example.org/manifest",
          "rendering": { "@id": "https://example.org/opera.pdf",
                         "label": "PDF", "format": "application/pdf" },
          "sequences": [{ "canvases": [
            { "label": "1r", "width": 1275, "height": 1650,
              "images": [{ "resource": { "service": { "@id": "https://img/a" } } }] }
          ]}]
        }"#;

        let manifest = parse(body.as_bytes()).unwrap();
        assert_eq!(manifest.renderings.len(), 1);
        assert!(manifest.renderings[0].is_pdf());
        assert_eq!(manifest.renderings[0].label.as_deref(), Some("PDF"));
    }

    #[test]
    fn reads_a_presentation_3_manifest_in_declared_order() {
        let manifest = parse(PRESENTATION_3.as_bytes()).unwrap();

        assert_eq!(manifest.pages.len(), 2);
        assert_eq!(manifest.pages[0].index, 1);
        assert_eq!(manifest.pages[0].label.as_deref(), Some("12r"));
        assert_eq!(manifest.pages[0].image_service, "https://img/1");
    }

    #[test]
    fn the_canvas_id_is_kept_as_the_page_s_stable_reference() {
        let p3 = parse(PRESENTATION_3.as_bytes()).unwrap();
        // La prima pagina non dichiara un `id` sul canvas: resta assente
        // invece di essere inventato dal servizio immagini.
        assert_eq!(p3.pages[0].canvas_id, None);

        let p2 = parse(PRESENTATION_2.as_bytes()).unwrap();
        assert_eq!(p2.pages[0].canvas_id, None);
    }

    #[test]
    fn a_declared_canvas_id_is_read_in_both_presentation_versions() {
        let p3 = parse(
            br#"{"items":[
              {"id":"https://example.org/canvas/1","width":100,"height":200,
               "items":[{"items":[{"body":{"service":[{"id":"https://img/1"}]}}]}]}
            ]}"#,
        )
        .unwrap();
        assert_eq!(
            p3.pages[0].canvas_id.as_deref(),
            Some("https://example.org/canvas/1")
        );

        let p2 = parse(
            br#"{"sequences":[{"canvases":[
              {"@id":"https://example.org/canvas/1","width":100,"height":200,
               "images":[{"resource":{"service":{"@id":"https://img/1"}}}]}
            ]}]}"#,
        )
        .unwrap();
        assert_eq!(
            p2.pages[0].canvas_id.as_deref(),
            Some("https://example.org/canvas/1")
        );
    }

    #[test]
    fn a_trailing_slash_in_the_service_does_not_become_a_double_slash() {
        let manifest = parse(PRESENTATION_3.as_bytes()).unwrap();

        assert_eq!(manifest.pages[1].image_service, "https://img/2");
    }

    #[test]
    fn keeps_licence_attribution_and_link_to_the_original() {
        let manifest = parse(PRESENTATION_3.as_bytes()).unwrap();

        assert!(manifest.rights.is_some());
        assert_eq!(manifest.attribution.as_deref(), Some("Biblioteca di prova"));
        assert_eq!(
            manifest.homepage.as_deref(),
            Some("https://example.org/opera")
        );
    }

    #[test]
    fn reads_the_older_manifests_too() {
        // Molte biblioteche non hanno migrato: ignorarle vorrebbe dire non
        // scaricare da loro.
        let manifest = parse(PRESENTATION_2.as_bytes()).unwrap();

        assert_eq!(manifest.pages.len(), 1);
        assert_eq!(manifest.pages[0].label.as_deref(), Some("1r"));
        assert_eq!(manifest.pages[0].image_service, "https://img/a");
        assert_eq!(manifest.attribution.as_deref(), Some("Biblioteca di prova"));
    }

    #[test]
    fn a_manifest_without_pages_is_a_format_error_not_an_empty_download() {
        let error = parse(br#"{"items":[]}"#).unwrap_err();

        assert_eq!(error.kind, ErrorKind::Format);
        assert!(!error.kind.is_retryable());
    }

    #[test]
    fn unreadable_bytes_are_a_format_error() {
        assert_eq!(parse(b"<html>").unwrap_err().kind, ErrorKind::Format);
    }

    #[test]
    fn the_image_url_follows_the_image_api() {
        assert_eq!(
            image_url("https://img/1", "2000,"),
            "https://img/1/full/2000,/0/default.jpg"
        );
        assert_eq!(
            image_url("https://img/1", "max"),
            "https://img/1/full/max/0/default.jpg"
        );
    }

    #[test]
    fn a_thumbnail_declared_by_the_library_is_the_one_we_use() {
        let manifest = parse(
            br#"{"items":[{"width":100,"height":200,
              "thumbnail":[{"id":"https://img/1/full/160,/0/default.jpg"}],
              "items":[{"items":[{"body":{"service":[{"id":"https://img/1"}]}}]}]}]}"#,
        )
        .unwrap();

        assert_eq!(manifest.pages.len(), 1);
        assert_eq!(manifest.pages[0].image_service, "https://img/1");
        // Chiedere al servizio una misura piccola fa ricavare l'immagine al
        // momento; questa è già pronta sul loro server.
        assert_eq!(
            manifest.pages[0].thumbnail.as_deref(),
            Some("https://img/1/full/160,/0/default.jpg")
        );
    }

    #[test]
    fn a_page_without_a_declared_thumbnail_says_so() {
        let manifest = parse(
            br#"{"items":[{"width":100,"height":200,
              "items":[{"items":[{"body":{"service":[{"id":"https://img/1"}]}}]}]}]}"#,
        )
        .unwrap();

        assert_eq!(manifest.pages[0].thumbnail, None);
    }

    #[test]
    fn the_declared_page_size_is_read() {
        // Serve a scegliere la misura da chiedere: le pagine di uno stesso libro
        // non hanno tutte la stessa dimensione, quindi nemmeno le misure che il
        // servizio tiene pronte sono le stesse.
        let manifest = parse(PRESENTATION_3.as_bytes()).unwrap();

        assert_eq!(manifest.pages[0].size, Some((2816, 4240)));
    }

    #[test]
    fn the_older_manifests_are_recognised_as_such() {
        let old = parse(PRESENTATION_2.as_bytes()).unwrap();

        assert!(old.presentation2);
    }

    #[test]
    fn a_canvas_without_an_image_service_is_skipped_not_guessed() {
        // L'indirizzo diretto del body è già un URL completo: attaccargli i
        // parametri della Image API produrrebbe un indirizzo che non esiste.
        let manifest = parse(
            br#"{"items":[
              {"items":[{"items":[{"body":{"id":"https://img/9/full/max/0/default.jpg"}}]}]},
              {"items":[{"items":[{"body":{"service":[{"id":"https://img/2"}]}}]}]}
            ]}"#,
        )
        .unwrap();

        assert_eq!(manifest.pages.len(), 1);
        assert_eq!(manifest.pages[0].image_service, "https://img/2");
        // La numerazione resta quella del manifesto: la pagina è la seconda.
        assert_eq!(manifest.pages[0].index, 2);
    }
}
