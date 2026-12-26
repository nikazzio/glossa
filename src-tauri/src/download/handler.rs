//! Gestore del lavoro `source_download`: il ciclo, e nient'altro.
//!
//! Ciclo di scaricamento:
//!
//! 1. manifesto — dal deposito se c'è, altrimenti dalla rete, conservato com'è
//!    arrivato;
//! 2. per ogni pagina nell'ordine dichiarato: salta se il file c'è già, calcola
//!    la larghezza, aspetta il turno verso l'host, chiedi, valida, promuovi,
//!    ricava la miniatura, riferisci (`pages::PageFetcher`);
//! 3. cartella di misura vuota a fine lavoro ⇒ `Err`.
//!
//! Due invarianti che il resto del modulo presuppone:
//!
//! - **il disco è la verità per i file**: nessuna riga per file nel database.
//!   Il conteggio lo dà la cartella, l'impronta il file di lato (`sidecar`).
//!   La pagina logica (`source_pages`, #217) è un'eccezione dichiarata: registra
//!   solo l'identità della pagina — ordine, etichetta, canvas — letta dal
//!   manifesto, non la presenza di un file. Riscaricare o ottimizzare non la
//!   tocca;
//! - nel deposito entra solo ciò che ha superato la validazione (`vault_io`).
//!
//! Non esiste più un punto di ripresa salvato: riprendere significa
//! rileggere la cartella.

use async_trait::async_trait;
use futures_util::StreamExt;
use serde::Deserialize;
use std::path::{Path, PathBuf};
use std::time::Duration;

use crate::iiif::network::NetworkProfile;
use crate::iiif::settings::SizePolicy;
use crate::images;
use crate::jobs::engine::{JobContext, JobHandler};
use crate::jobs::{ErrorKind, JobError, Outcome, Recovery, ResourceClass};
use crate::vault::{integrity, layout};

use super::catalog::{
    excluded_pages, profile_for, record_manifest, record_pages, size_policy_for, source_title,
};
use super::courtesy::{Courtesy, Lane, Signals};
use super::fetch::{build_client, fetch, host_of};
use super::inventory;
use super::manifest::{parse, Manifest, Page};
use super::pages::{one_declaring_long_waits, PageFetcher, PageOutcome, SharedRule};
use super::progress::{Progress, Reporter};
use super::sidecar;
use super::sizing::{self, SizeCap, SizingRule};
use super::vault_io::{discard, stage_and_promote, stopped_outcome};

pub const JOB_TYPE: &str = "source_download";

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadConfig {
    /// Chiave del registro dei provider: determina il profilo di rete.
    pub provider_key: String,
    /// Identificativo della digitalizzazione; nomina la cartella nel deposito.
    pub version_id: String,
    pub manifest_url: String,
    /// Tetto della misura: `max`, oppure il lato lungo in pixel. Nomina la
    /// cartella; la larghezza chiesta al servizio varia di pagina in pagina e
    /// **non** entra nel nome.
    #[serde(default = "default_size_tag")]
    pub size_tag: String,
    /// Lato lungo delle miniature, scelto alla messa in coda.
    #[serde(default = "default_thumbnail_edge")]
    pub thumbnail_edge: u32,
}

fn default_thumbnail_edge() -> u32 {
    images::DEFAULT_THUMBNAIL_EDGE
}

fn default_size_tag() -> String {
    crate::iiif::settings::DEFAULT_SIZE_CAP.to_string()
}

/// Fasi riportate al pannello. `negotiating` non esiste più: la misura si
/// calcola, non si negozia.
mod phase {
    pub const STARTING: &str = "starting";
    pub const MANIFEST: &str = "manifest";
    pub const DOWNLOADING: &str = "downloading";
}

/// Radice raggiungibile e area di transito pronta.
///
/// Radice assente ≠ file mancante: un disco staccato non si "ripara"
/// creando una cartella locale che ne prende il posto e si riempie di gigabyte
/// fuori posto.
///
/// `version_id` arriva dalla configurazione: la componente si valida, altrimenti
/// un valore con `..` creerebbe cartelle fuori dal deposito. Una cartella di
/// transito per digitalizzazione, perché sulla stessa fonte gira un lavoro solo.
fn open_staging(root: &Path, version_id: &str) -> Result<PathBuf, JobError> {
    if !root.is_dir() {
        return Err(JobError::new(
            ErrorKind::Storage,
            "vault_unreachable".to_string(),
        ));
    }
    let staging = root.join(layout::STAGING_DIR).join(
        layout::safe_component(version_id)
            .map_err(|error| JobError::new(ErrorKind::Internal, error))?,
    );
    std::fs::create_dir_all(&staging)
        .map_err(|error| JobError::new(ErrorKind::Storage, format!("area di transito: {error}")))?;
    Ok(staging)
}

/// L'esito del lavoro, letto sulla **cartella** e non su questo avvio: una
/// ripresa in cui le ultime venti pagine mancano non ha scaricato niente, ma il
/// libro c'è.
fn finished(
    id: &str,
    progress: &Progress,
    profile: &NetworkProfile,
    attempt: u32,
) -> Result<Outcome, JobError> {
    log::info!(
        "job download complete id={id} present={} skipped={} bytes={}",
        progress.present,
        progress.unavailable,
        progress.bytes
    );
    // Un libro con tutte le pagine escluse di proposito non ha niente da
    // scaricare: `present` resta a zero, ma non è un guasto, è il risultato
    // voluto. Senza questo confronto il lavoro falliva e ripartiva su un
    // libro che l'utente aveva deciso di non volere.
    if progress.present == 0 && progress.excluded < progress.total {
        // Cartella vuota per un guasto o cartella vuota per un rifiuto sono due
        // esiti diversi: il primo si ritenta, il secondo no. Dichiararli allo
        // stesso modo faceva finire in errore definitivo una rete caduta.
        let (kind, message) = if progress.faulty {
            (ErrorKind::Transport, "nessuna pagina è arrivata")
        } else {
            (
                ErrorKind::NotFound,
                "la biblioteca non ha servito nessuna pagina",
            )
        };
        return Err(JobError {
            retry_after: Some(Duration::from_secs(profile.wait_after(None, attempt, None))),
            ..JobError::new(kind, message.to_string())
        });
    }
    Ok(Outcome::Done)
}

/// Porta l'esito di una pagina dentro il conto del lavoro.
///
/// Le righe già note non si aggiornano: il ciclo passa su ogni pagina **una
/// volta sola**, quindi quello che si scriverebbe qui non lo rileggerebbe
/// nessuno.
fn account_for(outcome: &PageOutcome, progress: &mut Progress) {
    match outcome {
        PageOutcome::Written { bytes, .. } => {
            progress.present += 1;
            progress.bytes += bytes;
            progress.fetched(std::time::Instant::now(), *bytes);
        }
        // **Non** si conta: le pagine già sul disco sono quelle da cui il
        // conteggio è partito. Contarle di nuovo faceva arrivare un libro di
        // 126 pagine a «214 / 126» quando lo si riprendeva.
        PageOutcome::Present => {}
        // Un guasto si conta come le altre non arrivate, ma non lascia niente
        // sul disco: la ripresa la richiede di nuovo.
        PageOutcome::Faulty => {
            progress.unavailable += 1;
            progress.faulty = true;
        }
        PageOutcome::NotServed => progress.unavailable += 1,
        PageOutcome::Excluded => progress.excluded += 1,
        // Il ciclo esce prima: qui non arriva.
        PageOutcome::Stopped => {}
    }
}

/// Il turno di lettura sul conteggio vivo. Non si tiene mai mentre si aspetta:
/// le altre pagine in volo resterebbero ferme lì.
fn read_progress(progress: &std::sync::Mutex<Progress>) -> std::sync::MutexGuard<'_, Progress> {
    progress
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner())
}

/// Quello che ogni pagina in volo condivide con le altre.
struct PageWork<'a> {
    pages: &'a [Page],
    fetcher: &'a PageFetcher<'a>,
    rule: &'a SharedRule,
    known: &'a std::collections::BTreeMap<u32, sidecar::PageRecord>,
    /// Le pagine tolte di proposito: non si chiedono alla biblioteca.
    excluded: &'a std::collections::HashSet<u32>,
    reporter: &'a Reporter<'a>,
    progress: &'a std::sync::Mutex<Progress>,
    profile: &'a NetworkProfile,
    ctx: &'a JobContext,
}

/// Una pagina, dalla richiesta al suo esito.
///
/// Prende e torna la **posizione**, non la pagina: una chiusura che ricevesse un
/// prestito e ne restituisse un altro legato a quello non verrebbe accettata dal
/// compilatore per una durata qualsiasi.
async fn attempt_page(
    work: &PageWork<'_>,
    at_index: usize,
    signals: &Signals<'_>,
) -> (usize, Result<PageOutcome, JobError>) {
    let page = &work.pages[at_index];
    // Una pagina tolta dall'utente non si richiede: l'eliminazione deve durare,
    // altrimenti il primo scaricamento del libro la rimetterebbe al suo posto.
    if work.excluded.contains(&page.index) {
        return (at_index, Ok(PageOutcome::Excluded));
    }
    // Una bandiera per pagina: con più pagine in volo, una che passava
    // azzerava quella di una collega ferma in raffreddamento, e il pannello
    // smetteva di dire «in attesa della biblioteca» proprio quando era vero.
    let waiting = std::sync::atomic::AtomicBool::new(false);
    let signals = &Signals {
        stop: signals.stop,
        courtesy_wait: &waiting,
    };
    // Fermarsi significa non farne partire altre: quelle già in volo escono da
    // sole appena il turno non viene concesso.
    if work.ctx.pause_requested() || work.ctx.cancel_requested() {
        return (at_index, Ok(PageOutcome::Stopped));
    }
    let at = read_progress(work.progress).snapshot(work.profile);
    let outcome = one_declaring_long_waits(
        work.fetcher,
        work.rule,
        page,
        work.known,
        at,
        work.reporter,
        signals,
    )
    .await;
    (at_index, outcome)
}

/// Dove cercare il manifesto e con che ritmo chiederlo.
struct ManifestSource<'a> {
    client: &'a reqwest::Client,
    profile: &'a NetworkProfile,
    config: &'a DownloadConfig,
    root: &'a Path,
    staging: &'a Path,
}

/// Quello che la preparazione mette insieme prima che il ciclo cominci.
struct Prepared {
    config: DownloadConfig,
    profile: NetworkProfile,
    client: reqwest::Client,
    root: PathBuf,
    staging: PathBuf,
    manifest: Manifest,
    title: String,
    cap: SizeCap,
    size_dir: PathBuf,
    /// Come calcolare la misura per questo libro. Decisa qui perché qui
    /// ci sono già client, profilo e manifesto; il ciclo la può solo declassare
    /// a `Full` dopo un rifiuto.
    rule: SizingRule,
}

pub struct SourceDownloadJob {
    /// Contatori di cortesia per host: pause, raffica, raffreddamenti.
    courtesy: std::sync::Arc<Courtesy>,
}

impl SourceDownloadJob {
    pub fn new(courtesy: std::sync::Arc<Courtesy>) -> Self {
        Self { courtesy }
    }
}

#[async_trait]
impl JobHandler for SourceDownloadJob {
    fn resource_class(&self) -> ResourceClass {
        ResourceClass::Network
    }

    fn recovery(&self) -> Recovery {
        // Riprendere = rileggere la cartella e saltare i file presenti.
        Recovery::Resumable
    }

    async fn run(&self, ctx: JobContext) -> Result<Outcome, JobError> {
        let stop = || ctx.pause_requested() || ctx.cancel_requested();
        // Alzato dalla cortesia mentre è lei a imporre l'attesa: distingue
        // «fermo per i limiti della biblioteca» da «server lento».
        let courtesy_wait = std::sync::atomic::AtomicBool::new(false);
        let signals = Signals {
            stop: &stop,
            courtesy_wait: &courtesy_wait,
        };

        let Some(prepared) = self.prepare(&ctx, &signals).await? else {
            return Ok(if ctx.cancel_requested() {
                Outcome::Cancelled
            } else {
                Outcome::Paused
            });
        };
        self.download(&ctx, &prepared, &signals).await
    }
}

impl SourceDownloadJob {
    /// Configurazione, deposito, manifesto: tutto ciò che serve prima di
    /// cominciare. `Ok(None)` = fermato mentre aspettava il turno.
    async fn prepare(
        &self,
        ctx: &JobContext,
        signals: &Signals<'_>,
    ) -> Result<Option<Prepared>, JobError> {
        ctx.report_phase(phase::STARTING).await;

        let config: DownloadConfig = serde_json::from_str(&ctx.config).map_err(|error| {
            JobError::new(ErrorKind::Internal, format!("configurazione: {error}"))
        })?;
        let profile = profile_for(ctx, &config).await;
        let client = build_client(&profile)?;

        let root = ctx
            .vault_root()
            .await
            .map_err(|error| JobError::new(ErrorKind::Storage, error))?;
        let staging = open_staging(&root, &config.version_id)?;

        ctx.report_phase(phase::MANIFEST).await;
        let Some(bytes) = self
            .read_or_fetch_manifest(
                ctx,
                &ManifestSource {
                    client: &client,
                    profile: &profile,
                    config: &config,
                    root: &root,
                    staging: &staging,
                },
                signals,
            )
            .await?
        else {
            return Ok(None);
        };
        let manifest = parse(&bytes)?;
        let total = manifest.pages.len() as u32;
        let title = source_title(ctx, &config.version_id)
            .await
            .unwrap_or_else(|| config.version_id.clone());
        record_manifest(ctx, &config, total, &manifest).await?;
        record_pages(ctx, &config.version_id, &manifest).await?;

        let cap = SizeCap::parse(&config.size_tag);
        let size_dir = root.join(
            layout::pages_dir(&config.provider_key, &config.version_id)
                .map_err(|error| JobError::new(ErrorKind::Internal, error))?
                .join(cap.folder()),
        );

        let policy = size_policy_for(ctx, &config).await;
        let rule = self
            .decide_rule(&client, &profile, &manifest, cap, policy, signals)
            .await;
        log::info!(
            "job download starting id={} provider={} pages={total} cap={} rule={rule:?}",
            ctx.id,
            config.provider_key,
            config.size_tag
        );

        Ok(Some(Prepared {
            config,
            profile,
            client,
            root,
            staging,
            manifest,
            title,
            cap,
            size_dir,
            rule,
        }))
    }

    /// Il ciclo sulle pagine, con più pagine in volo insieme.
    ///
    /// Quante lo dice il profilo della biblioteca (`bulk_workers`), e comunque
    /// mai tante da occupare tutti i posti verso quell'host: una pagina alla
    /// volta era il motivo principale per cui un libro richiedeva decine di
    /// minuti. Il conteggio e il resoconto restano di **questo** ciclo: le
    /// pagine chiedono, chi le raccoglie conta.
    async fn download(
        &self,
        ctx: &JobContext,
        prepared: &Prepared,
        signals: &Signals<'_>,
    ) -> Result<Outcome, JobError> {
        let Prepared {
            config,
            profile,
            client,
            root,
            staging,
            manifest,
            title,
            cap,
            size_dir,
            rule,
        } = prepared;

        // Stato di partenza letto dal disco, non da un punto salvato.
        let known = sidecar::read(size_dir);
        let excluded = excluded_pages(ctx, &config.version_id).await?;
        let start = inventory::read_size_folder(cap.folder(), size_dir, false);
        let rule = SharedRule::new(rule.clone());

        ctx.report_phase(phase::DOWNLOADING).await;
        let host = host_of(&config.manifest_url).unwrap_or_default();
        let fetcher = PageFetcher {
            courtesy: &self.courtesy,
            client,
            profile,
            config,
            manifest,
            cap: *cap,
            size_dir,
            staging,
            root,
            attempt: ctx.attempt,
            max_attempts: ctx.max_attempts,
        };
        let reporter = Reporter { ctx, title };
        let progress = std::sync::Mutex::new(Progress {
            present: start.pages,
            total: manifest.pages.len() as u32,
            bytes: start.bytes,
            unavailable: 0,
            excluded: 0,
            faulty: false,
            recent: std::collections::VecDeque::new(),
        });
        let workers = profile.bulk_workers();
        log::info!(
            "job download pages id={} workers={workers} host_concurrency={}",
            ctx.id,
            profile.host_concurrency
        );
        let shared = PageWork {
            pages: &manifest.pages,
            fetcher: &fetcher,
            rule: &rule,
            known: &known,
            excluded: &excluded,
            reporter: &reporter,
            progress: &progress,
            profile,
            ctx,
        };

        let mut in_flight = futures_util::stream::iter(0..manifest.pages.len())
            .map(|at_index| attempt_page(&shared, at_index, signals))
            .buffer_unordered(workers);

        // Uscire dal ciclo non basta: l'area di transito si svuota **dopo** che
        // le pagine ancora in volo sono state lasciate cadere, altrimenti una di
        // loro starebbe scrivendo nella cartella che si sta cancellando.
        let mut failure = None;
        let mut stopped = false;
        while let Some((at_index, outcome)) = in_flight.next().await {
            let page = &manifest.pages[at_index];
            let outcome = match outcome {
                Ok(outcome) => outcome,
                Err(error) => {
                    failure = Some(error);
                    break;
                }
            };
            if matches!(outcome, PageOutcome::Stopped) {
                stopped = true;
                break;
            }

            // Il turno si tiene per contare e comporre la riga, non per
            // riferirla: riferire è un'attesa, e le altre pagine non devono
            // fermarsi lì.
            let (at, detail) = {
                let mut progress = read_progress(&progress);
                account_for(&outcome, &mut progress);
                (
                    progress.snapshot(profile),
                    progress.detail(
                        &config.size_tag,
                        &config.provider_key,
                        &host,
                        page,
                        &outcome,
                    ),
                )
            };
            reporter.advanced(at, &detail).await;
        }
        drop(in_flight);

        if let Some(error) = failure {
            discard(staging);
            return Err(error);
        }
        if stopped {
            return Ok(stopped_outcome(ctx.cancel_requested(), staging));
        }

        discard(staging);
        let progress = progress
            .into_inner()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        finished(&ctx.id, &progress, profile, ctx.attempt)
    }

    /// Manifesto dal deposito, o dalla rete conservandolo com'è arrivato
    /// `Ok(None)` = fermato mentre aspettava il turno.
    async fn read_or_fetch_manifest(
        &self,
        ctx: &JobContext,
        source: &ManifestSource<'_>,
        signals: &Signals<'_>,
    ) -> Result<Option<Vec<u8>>, JobError> {
        let ManifestSource {
            client,
            profile,
            config,
            root,
            staging,
        } = source;
        let manifest_path = root.join(
            layout::manifest_path(&config.provider_key, &config.version_id)
                .map_err(|error| JobError::new(ErrorKind::Internal, error))?,
        );
        if manifest_path.is_file() {
            return std::fs::read(&manifest_path)
                .map(Some)
                .map_err(|error| JobError::new(ErrorKind::Storage, error.to_string()));
        }
        let Some(fetched) = fetch(
            client,
            &self.courtesy,
            profile,
            &config.manifest_url,
            Lane::Bulk,
            ctx.attempt,
            signals,
        )
        .await
        .inspect_err(|_| discard(staging))?
        else {
            return Ok(None);
        };
        stage_and_promote(
            &staging.join("manifest.json"),
            &manifest_path,
            &fetched.bytes,
            integrity::FileKind::Manifest,
        )?;
        Ok(Some(fetched.bytes))
    }

    /// Legge il descrittore della prima pagina e ne ricava la regola di calcolo
    /// per tutto il libro. Costo: una richiesta, 4,3 s misurati.
    async fn decide_rule(
        &self,
        client: &reqwest::Client,
        profile: &NetworkProfile,
        manifest: &Manifest,
        cap: SizeCap,
        policy: SizePolicy,
        signals: &Signals<'_>,
    ) -> SizingRule {
        if matches!(cap, SizeCap::Max) {
            return SizingRule::Full;
        }
        if matches!(policy, SizePolicy::Exact) {
            return SizingRule::ExactWidth;
        }
        let Some(page) = manifest.pages.first() else {
            return SizingRule::ExactWidth;
        };
        // Per Gallica la misura non dipende dal descrittore: chiederlo
        // consumerebbe la quota senza cambiare niente.
        if crate::iiif::gallica::is_gateway(&page.image_service) {
            return SizingRule::ExactWidth;
        }
        let url = sizing::info_url(&page.image_service);
        let info = match fetch(
            client,
            &self.courtesy,
            profile,
            &url,
            Lane::Bulk,
            1,
            signals,
        )
        .await
        {
            Ok(Some(fetched)) => serde_json::from_slice::<serde_json::Value>(&fetched.bytes).ok(),
            // Silenzio passeggero o descrittore illeggibile: regola generale
            // (fatto 6). Non si riprova: il guadagno è di velocità, non di esito.
            _ => None,
        };
        sizing::rule_from_info(info.as_ref(), cap, policy)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn resumed_book(present: u32, total: u32) -> Progress {
        Progress {
            present,
            total,
            bytes: 0,
            unavailable: 0,
            excluded: 0,
            faulty: false,
            recent: std::collections::VecDeque::new(),
        }
    }

    #[test]
    fn a_page_already_on_disk_is_not_counted_a_second_time() {
        // Il conteggio parte da quello che c'è nella cartella: ricontare le
        // stesse pagine mentre il ciclo le attraversa portava un libro di 126
        // pagine a dichiararne 214.
        let mut progress = resumed_book(88, 126);

        for _ in 0..88 {
            account_for(&PageOutcome::Present, &mut progress);
        }

        assert_eq!(progress.present, 88);
        assert!(progress.ratio() <= 1.0);
    }

    #[test]
    fn a_page_arrived_now_is_added_to_the_ones_already_there() {
        let mut progress = resumed_book(88, 126);

        account_for(
            &PageOutcome::Written {
                bytes: 1_000,
                token: "987,".into(),
                pixels: None,
            },
            &mut progress,
        );

        assert_eq!(progress.present, 89);
        assert_eq!(progress.bytes, 1_000);
    }
}
