//! Gallica attraverso `openapi.bnf.fr`, il servizio che la BnF riserva ai programmi.
//!
//! `gallica.bnf.fr` resta il sito per il browser: ai programmi risponde 403. Qui
//! stanno gli indirizzi, le quote dichiarate e il limite delle pagine intere.

use super::network::NetworkProfile;

const GATEWAY_HOST: &str = "openapi.bnf.fr";
const SITE_HOST: &str = "gallica.bnf.fr";
const SITE_DOCUMENTS: &str = "https://gallica.bnf.fr/ark:/";
const PREPARED_IMAGES: &str = "https://openapi.bnf.fr/image/gallica/1.0.0/ark:/";

pub const SRU_URL: &str = "https://openapi.bnf.fr/recherche/sru/gallica/1.0.0/sru";

/// Codice mostrato dall'interfaccia quando Gallica risponde 403.
pub const REFUSED: &str = "library_refused";

/// Larghezza massima di una pagina intera chiesta con una misura esplicita.
/// `max` invece vale metà della scansione, quindi conviene solo oltre il doppio.
const EXPLICIT_WIDTH_LIMIT: u32 = 1500;

pub fn manifest_url(naan: &str, doc_id: &str) -> String {
    format!(
        "https://openapi.bnf.fr/presentation/iiif/gallica/1.0.0/presentation/v3/ark:/{naan}/{doc_id}/manifest.json"
    )
}

pub fn thumbnail_url(naan: &str, doc_id: &str) -> String {
    format!("{PREPARED_IMAGES}{naan}/{doc_id}.thumbnail")
}

/// Le schede SRU dichiarano la miniatura sul sito: stesso percorso, altro host.
pub fn declared_thumbnail(url: &str) -> Option<String> {
    url.strip_prefix(SITE_DOCUMENTS)
        .map(|document| format!("{PREPARED_IMAGES}{document}"))
}

fn has_host(url: &str, hosts: &[&str]) -> bool {
    url::Url::parse(url)
        .ok()
        .and_then(|parsed| parsed.host_str().map(|host| hosts.contains(&host)))
        .unwrap_or(false)
}

pub fn is_gallica(url: &str) -> bool {
    has_host(url, &[GATEWAY_HOST, SITE_HOST])
}

pub fn is_gateway(url: &str) -> bool {
    has_host(url, &[GATEWAY_HOST])
}

/// Quota dichiarata dalla BnF, per minuto e per indirizzo IP.
struct Quota {
    path: &'static str,
    window: &'static str,
    requests: u32,
    bytes: Option<u64>,
}

/// La somma delle richieste è 150, il tetto comune a tutti i servizi: per questo
/// le immagini IIIF si fermano a 85 invece delle 100 ammesse. Il peso si ferma
/// sotto i 15 MB perché una pagina già in viaggio si conta solo all'arrivo.
const QUOTAS: [Quota; 4] = [
    Quota {
        path: "/recherche/",
        window: "openapi.bnf.fr/recherche",
        requests: 10,
        bytes: None,
    },
    Quota {
        path: "/presentation/",
        window: "openapi.bnf.fr/presentation",
        requests: 5,
        bytes: None,
    },
    Quota {
        path: "/image/iiif/",
        window: "openapi.bnf.fr/image/iiif",
        requests: 85,
        bytes: Some(12_000_000),
    },
    Quota {
        path: "/image/gallica/",
        window: "openapi.bnf.fr/image/gallica",
        requests: 50,
        bytes: None,
    },
];

/// La finestra di cortesia del servizio a cui appartiene l'indirizzo.
pub fn quota_window(url: &str) -> Option<&'static str> {
    let parsed = url::Url::parse(url).ok()?;
    if parsed.host_str() != Some(GATEWAY_HOST) {
        return None;
    }
    QUOTAS
        .iter()
        .find(|quota| parsed.path().starts_with(quota.path))
        .map(|quota| quota.window)
}

/// Il ritmo scelto nelle Impostazioni, mai oltre la quota del servizio.
pub fn within_quota(profile: NetworkProfile, window: &str) -> NetworkProfile {
    match QUOTAS.iter().find(|quota| quota.window == window) {
        Some(quota) => NetworkProfile {
            burst_requests: profile.burst_requests.min(quota.requests),
            burst_window_secs: profile.burst_window_secs.max(60),
            ..profile
        },
        None => profile,
    }
}

/// I byte ricevibili in una finestra, dove la BnF li limita.
pub fn byte_quota(window: &str) -> Option<u64> {
    QUOTAS
        .iter()
        .find(|quota| quota.window == window)
        .and_then(|quota| quota.bytes)
}

/// La misura da chiedere per avere una pagina intera larga al più `wanted`,
/// scegliendo fra le due forme che il servizio accetta quella più grande.
pub fn whole_page_token(page_width: u32, wanted: u32) -> String {
    let half = page_width / 2;
    if half > EXPLICIT_WIDTH_LIMIT && half <= wanted {
        return "max".to_string();
    }
    format!("{},", wanted.min(page_width).clamp(1, EXPLICIT_WIDTH_LIMIT))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::iiif::network::GALLICA;

    #[test]
    fn each_service_has_its_own_window() {
        let window = |url: &str| quota_window(url);
        assert_eq!(window(SRU_URL), Some("openapi.bnf.fr/recherche"));
        assert_eq!(
            window(&manifest_url("12148", "bpt6k1")),
            Some("openapi.bnf.fr/presentation")
        );
        assert_eq!(
            window(&thumbnail_url("12148", "bpt6k1")),
            Some("openapi.bnf.fr/image/gallica")
        );
        assert_eq!(
            window("https://openapi.bnf.fr/image/iiif/gallica/1.0.0/image/v3/ark:/12148/bpt6k1/f1/info.json"),
            Some("openapi.bnf.fr/image/iiif")
        );
        assert_eq!(window("https://digi.vatlib.it/image/iiif/1"), None);
    }

    #[test]
    fn the_quotas_together_stay_within_the_common_limit() {
        let total: u32 = QUOTAS.iter().map(|quota| quota.requests).sum();
        assert!(total <= 150);
    }

    #[test]
    fn a_faster_rhythm_never_exceeds_the_quota_and_a_slower_one_is_kept() {
        let fast = within_quota(GALLICA, "openapi.bnf.fr/presentation");
        assert_eq!((fast.burst_requests, fast.burst_window_secs), (5, 60));

        let slow = NetworkProfile {
            burst_requests: 2,
            ..GALLICA
        };
        assert_eq!(
            within_quota(slow, "openapi.bnf.fr/presentation").burst_requests,
            2
        );
        assert_eq!(within_quota(GALLICA, "archive.org"), GALLICA);
    }

    #[test]
    fn whole_pages_use_the_form_that_gives_more_pixels() {
        assert_eq!(whole_page_token(1348, u32::MAX), "1348,");
        assert_eq!(whole_page_token(2600, u32::MAX), "1500,");
        assert_eq!(whole_page_token(5078, u32::MAX), "max");
        assert_eq!(whole_page_token(5078, 1513), "1500,");
        assert_eq!(whole_page_token(5078, 800), "800,");
    }

    #[test]
    fn a_thumbnail_declared_on_the_site_is_asked_to_the_gateway() {
        assert_eq!(
            declared_thumbnail("https://gallica.bnf.fr/ark:/12148/cb34/date.thumbnail").as_deref(),
            Some("https://openapi.bnf.fr/image/gallica/1.0.0/ark:/12148/cb34/date.thumbnail")
        );
        assert_eq!(declared_thumbnail("https://example.org/1.jpg"), None);
    }
}
