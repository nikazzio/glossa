//! Le cartelle di misura **sono** l'inventario, e si leggono da sole.
//!
//! È la cosa che il deposito sa dire meglio del database. Le
//! domande che l'interfaccia deve poter fare hanno tutte risposta guardando il
//! disco, senza nessuna interrogazione e senza nessun accordo da mantenere:
//!
//! | Domanda | Risposta |
//! |---|---|
//! | a che misure ho questo libro? | i nomi delle cartelle dentro `pages/` |
//! | quante pagine a ciascuna? | quanti file in ognuna |
//! | è completo, a quella misura? | quei file contro il conteggio atteso |
//! | questo libro è solo online? | non c'è nessuna cartella `pages/` |
//! | quanto occupa, per misura? | la dimensione di ogni cartella |
//!
//! **La misura principale è quella con più pagine.** Serve a non chiamare
//! incompleto ciò che non lo è: una cartella `max` con tre file su 328 non è un
//! libro a metà, è un libro completo a 2000 con tre pagine prese a risoluzione
//! piena di proposito.

use std::path::{Path, PathBuf};

use serde::Serialize;

use crate::download::sidecar;

/// Una cartella di misura, letta dal disco.
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SizeFolder {
    /// Il nome della cartella, che è il **tetto** con cui si è scaricato.
    pub size_tag: String,
    /// Quante pagine ci sono davvero.
    pub pages: u32,
    /// Quanto occupano, file di lato compreso.
    pub bytes: u64,
    /// Quante pagine la biblioteca ha dichiarato di non servire: è ciò che
    /// permette di dire «completo per quanto la biblioteca serve» invece di un
    /// «incompleto» che sembra un lavoro a metà.
    pub missing: u32,
    /// Vero per una copia ricavata in locale dall'ottimizzazione (`derived/`),
    /// falso per una scaricata davvero dalla biblioteca (`providers/`).
    pub derived: bool,
    /// I pixel della pagina più grande fra quelle ricevute: il nome della
    /// cartella dice cosa si è chiesto, non cosa la biblioteca ha servito.
    pub largest_page: Option<(u32, u32)>,
}

/// Il documento unico presente sul computer: un file, non una cartella di
/// pagine. Sta accanto alle misure e non fra di esse, perché non è una misura
/// della stessa copia ma un'altra copia dell'opera.
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DocumentCopy {
    pub extraction_too_large: bool,
    /// Quanto occupa il file.
    pub bytes: u64,
    /// Quante pagine ha davvero, contate dal file all'arrivo. Assente quando il
    /// documento non si è potuto aprire per contarle.
    pub pages: Option<u32>,
    /// Da quale indirizzo è arrivato.
    pub source_url: Option<String>,
    pub imported_from: Option<String>,
    /// Quando è arrivato, in secondi.
    pub downloaded_at: Option<i64>,
}

/// Cosa si ha di una digitalizzazione, e a che misure.
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct VersionInventory {
    pub version_id: String,
    /// La biblioteca sotto cui stanno i file. Si legge dal percorso e non dal
    /// database, perché una digitalizzazione può aver lasciato cartelle sotto
    /// chiavi diverse.
    pub provider_key: String,
    pub sizes: Vec<SizeFolder>,
    /// La misura con cui il libro è stato scaricato: quella con più pagine.
    pub principal: Option<String>,
    /// Vero se il manifesto conservato è al suo posto.
    pub has_manifest: bool,
    /// Il documento unico, quando la biblioteca ne serve uno ed è stato
    /// scaricato.
    pub document: Option<DocumentCopy>,
}

impl VersionInventory {
    /// Le pagine della misura principale: è il conteggio che la scheda mostra.
    pub fn principal_pages(&self) -> u32 {
        self.principal
            .as_ref()
            .and_then(|tag| self.sizes.iter().find(|size| &size.size_tag == tag))
            .map(|size| size.pages)
            .unwrap_or(0)
    }
}

/// L'inventario di una digitalizzazione, cercata **sotto tutte le biblioteche**:
/// la chiave si deduce da dati che possono essere già stati cancellati.
pub fn of_version(root: &Path, version_id: &str) -> Option<VersionInventory> {
    // La più fornita vince; a pari conteggio vince il nome della biblioteca,
    // così la risposta non dipende dall'ordine in cui il sistema elenca le
    // cartelle — che non è lo stesso su due macchine.
    version_folders(root, version_id)
        .into_iter()
        .map(|(provider_key, folder)| read_folder(root, &provider_key, version_id, &folder))
        .max_by(|a, b| {
            a.principal_pages()
                .cmp(&b.principal_pages())
                .then_with(|| b.provider_key.cmp(&a.provider_key))
        })
}

/// L'inventario di tutto il deposito, una voce per digitalizzazione trovata.
pub fn of_vault(root: &Path) -> Vec<VersionInventory> {
    let mut found = Vec::new();
    let Ok(providers) = std::fs::read_dir(root.join(crate::vault::layout::PROVIDERS_DIR)) else {
        return found;
    };
    for provider in providers.flatten() {
        let provider_key = provider.file_name().to_string_lossy().to_string();
        let Ok(versions) = std::fs::read_dir(provider.path()) else {
            continue;
        };
        for version in versions.flatten() {
            if !version.path().is_dir() {
                continue;
            }
            let version_id = version.file_name().to_string_lossy().to_string();
            found.push(read_folder(
                root,
                &provider_key,
                &version_id,
                &version.path(),
            ));
        }
    }
    found
}

fn version_folders(root: &Path, version_id: &str) -> Vec<(String, PathBuf)> {
    let Ok(providers) = std::fs::read_dir(root.join(crate::vault::layout::PROVIDERS_DIR)) else {
        return Vec::new();
    };
    providers
        .flatten()
        .filter_map(|provider| {
            let folder = provider.path().join(version_id);
            folder
                .is_dir()
                .then(|| (provider.file_name().to_string_lossy().to_string(), folder))
        })
        .collect()
}

fn read_folder(
    root: &Path,
    provider_key: &str,
    version_id: &str,
    folder: &Path,
) -> VersionInventory {
    let mut sizes: Vec<SizeFolder> = Vec::new();
    if let Ok(entries) = std::fs::read_dir(folder.join(crate::vault::layout::PAGES_DIR)) {
        for entry in entries.flatten() {
            if !entry.path().is_dir() {
                continue;
            }
            sizes.push(read_size_folder(
                entry.file_name().to_string_lossy().to_string(),
                &entry.path(),
                false,
            ));
        }
    }
    // Le copie ricavate in locale (l'ottimizzazione) stanno fuori da
    // `providers/`, apposta: "libera spazio" sulle pagine scaricate non deve
    // portarsele via. Si scandiscono a parte e si sommano alla stessa lista.
    if let Ok(derived_dir) = crate::vault::layout::derived_version_dir(provider_key, version_id) {
        if let Ok(entries) = std::fs::read_dir(root.join(derived_dir)) {
            for entry in entries.flatten() {
                if !entry.path().is_dir() {
                    continue;
                }
                sizes.push(read_size_folder(
                    entry.file_name().to_string_lossy().to_string(),
                    &entry.path(),
                    true,
                ));
            }
        }
    }
    // La più fornita: è quella con cui il libro è stato scaricato. A parità
    // vince il nome, così l'ordine non dipende da come il sistema elenca.
    sizes.sort_by(|a, b| {
        b.pages
            .cmp(&a.pages)
            .then_with(|| a.size_tag.cmp(&b.size_tag))
    });
    // La principale è sempre una scaricata davvero, quando ce n'è una: una
    // copia ricavata in locale ha per forza lo stesso conteggio della sua
    // fonte, e sceglierla per un pareggio alfabetico direbbe una bugia su
    // cosa si è davvero scaricato. Solo se l'originale non c'è più (tolto per
    // liberare spazio, tenendo la copia) si accetta la migliore rimasta.
    let principal = sizes
        .iter()
        .find(|size| !size.derived && size.pages > 0)
        .or_else(|| sizes.iter().find(|size| size.pages > 0))
        .map(|size| size.size_tag.clone());
    VersionInventory {
        version_id: version_id.to_string(),
        provider_key: provider_key.to_string(),
        sizes,
        principal,
        has_manifest: folder.join(crate::vault::layout::MANIFEST_FILE).is_file(),
        document: read_document(folder),
    }
}

/// Il documento presente nella cartella della digitalizzazione, quando c'è.
///
/// Lo spazio lo dice il file di sistema, come per ogni altra cosa del deposito;
/// il conteggio delle pagine no — contarle significa riaprire il documento
/// intero — e si legge dalla scheda scritta all'arrivo.
fn read_document(folder: &Path) -> Option<DocumentCopy> {
    let path = folder.join(crate::vault::layout::DOCUMENT_FILE);
    let bytes = std::fs::metadata(&path).ok().filter(|m| m.is_file())?.len();
    let record =
        crate::download::pdf::record_at(&folder.join(crate::vault::layout::DOCUMENT_META_FILE));
    Some(DocumentCopy {
        extraction_too_large: bytes > super::pdf::MAX_COUNTABLE_BYTES,
        bytes,
        pages: record.as_ref().and_then(|record| record.pages),
        source_url: record.as_ref().map(|record| record.source_url.clone()),
        downloaded_at: record.as_ref().map(|record| record.downloaded_at),
        imported_from: record.and_then(|record| record.imported_from),
    })
}

/// Quante pagine ci sono in una cartella di misura, quanto occupano e quante la
/// biblioteca ha dichiarato di non servire. **Il file di lato pesa ma non è una
/// pagina**: la regola sta qui e in nessun altro posto, perché il ciclo dello
/// scaricamento chiede a questa funzione il suo stato di partenza.
pub(crate) fn read_size_folder(size_tag: String, dir: &Path, derived: bool) -> SizeFolder {
    let mut pages = 0;
    let mut bytes = 0;
    if let Ok(entries) = std::fs::read_dir(dir) {
        for entry in entries.flatten() {
            let Ok(metadata) = entry.metadata() else {
                continue;
            };
            if !metadata.is_file() {
                continue;
            }
            bytes += metadata.len();
            // Il file di lato occupa spazio ma non è una pagina.
            if entry.file_name().to_string_lossy() != sidecar::SIDECAR_FILE {
                pages += 1;
            }
        }
    }
    let records = sidecar::read(dir);
    let missing = records
        .values()
        .filter(|record| record.is_missing())
        .count() as u32;
    // La riga di una pagina tolta resta nel file di lato: conta solo chi c'è.
    let largest_page = records
        .values()
        .filter(|record| {
            dir.join(crate::vault::layout::page_file_name(record.index))
                .is_file()
        })
        .filter_map(|record| record.got)
        .max_by_key(|(width, height)| u64::from(*width) * u64::from(*height));
    SizeFolder {
        size_tag,
        pages,
        bytes,
        missing,
        derived,
        largest_page,
    }
}

/// L'inventario di una digitalizzazione. `None` se non c'è niente sul disco:
/// è il caso del libro solo online.
#[tauri::command]
pub fn version_inventory(
    app: tauri::AppHandle,
    version_id: String,
) -> Result<Option<VersionInventory>, String> {
    let root = crate::vault::commands::root_of(&app)?;
    Ok(of_version(&root, &version_id))
}

/// L'inventario di tutto il deposito: una voce per digitalizzazione trovata.
/// Sostituisce il `COUNT` sulle righe per pagina nella scheda di Biblioteca.
#[tauri::command]
pub fn library_inventory(app: tauri::AppHandle) -> Result<Vec<VersionInventory>, String> {
    let root = crate::vault::commands::root_of(&app)?;
    Ok(of_vault(&root))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_vault(name: &str) -> PathBuf {
        let root = std::env::temp_dir().join(format!("glossa-inventory-{name}"));
        let _ = std::fs::remove_dir_all(&root);
        root
    }

    fn put_page(root: &Path, provider: &str, version: &str, size: &str, index: u32) {
        let dir = root
            .join(crate::vault::layout::PROVIDERS_DIR)
            .join(provider)
            .join(version)
            .join(crate::vault::layout::PAGES_DIR)
            .join(size);
        std::fs::create_dir_all(&dir).expect("cartella");
        std::fs::write(dir.join(format!("{index:04}.jpg")), b"pixel").expect("pagina");
    }

    fn put_derived_page(root: &Path, provider: &str, version: &str, size: &str, index: u32) {
        let dir = root
            .join(crate::vault::layout::DERIVED_DIR)
            .join(provider)
            .join(version)
            .join(size);
        std::fs::create_dir_all(&dir).expect("cartella");
        std::fs::write(dir.join(format!("{index:04}.jpg")), b"pixel").expect("pagina");
    }

    #[test]
    fn a_folder_says_the_pixels_of_the_largest_page_still_on_disk() {
        let root = temp_vault("received");
        put_page(&root, "gallica", "v1", "2000", 1);
        let dir = root.join("providers/gallica/v1/pages/2000");
        for (index, got) in [(1, (1348, 2324)), (2, (2539, 3355))] {
            sidecar::append(
                &dir,
                &sidecar::PageRecord {
                    index,
                    label: None,
                    got: Some(got),
                    bytes: None,
                    checksum: None,
                    at: 0,
                    note: None,
                },
            )
            .expect("riga");
        }

        let inventory = of_version(&root, "v1").expect("inventario");

        assert_eq!(inventory.sizes[0].largest_page, Some((1348, 2324)));
    }

    #[test]
    fn the_folders_say_what_there_is_and_at_what_size() {
        let root = temp_vault("sizes");
        for index in 1..=3 {
            put_page(&root, "archive_org", "v1", "2000", index);
        }
        put_page(&root, "archive_org", "v1", "max", 7);

        let inventory = of_version(&root, "v1").expect("la digitalizzazione c'è");

        assert_eq!(inventory.provider_key, "archive_org");
        assert_eq!(inventory.sizes.len(), 2);
        // La principale è la più fornita, non la più grande.
        assert_eq!(inventory.principal.as_deref(), Some("2000"));
        assert_eq!(inventory.principal_pages(), 3);
    }

    #[test]
    fn a_page_taken_whole_on_purpose_does_not_make_the_book_incomplete() {
        let root = temp_vault("mixed");
        for index in 1..=328 {
            put_page(&root, "archive_org", "v1", "2000", index);
        }
        put_page(&root, "archive_org", "v1", "max", 34);

        let inventory = of_version(&root, "v1").expect("la digitalizzazione c'è");

        // Completo a 2000, più una a piena risoluzione: non un libro a metà.
        assert_eq!(inventory.principal_pages(), 328);
        let extra = inventory
            .sizes
            .iter()
            .find(|size| size.size_tag == "max")
            .expect("la cartella max c'è");
        assert_eq!(extra.pages, 1);
    }

    #[test]
    fn two_sizes_with_the_same_number_of_pages_still_have_one_principal() {
        // Lo stesso libro scaricato due volte con tetti diversi. La finestra si
        // fida di questa dichiarazione invece di confrontare i conteggi, quindi
        // qui la risposta deve essere una sola e sempre la stessa.
        let root = temp_vault("tie");
        for index in 1..=10 {
            put_page(&root, "archive_org", "v1", "2000", index);
            put_page(&root, "archive_org", "v1", "max", index);
        }

        let inventory = of_version(&root, "v1").expect("la digitalizzazione c'è");

        assert_eq!(inventory.principal.as_deref(), Some("2000"));
        assert_eq!(inventory.principal_pages(), 10);
    }

    #[test]
    fn a_derived_copy_never_outranks_the_real_download_even_at_a_tie() {
        // La copia compressa ha per costruzione lo stesso numero di pagine
        // dell'originale da cui viene: un pareggio non deve farla vincere per
        // ordine alfabetico, o "principale" smetterebbe di voler dire "quella
        // scaricata davvero".
        let root = temp_vault("derived-tie");
        for index in 1..=10 {
            put_page(&root, "gallica", "v1", "2000", index);
            put_derived_page(&root, "gallica", "v1", "500", index);
        }

        let inventory = of_version(&root, "v1").expect("la digitalizzazione c'è");

        assert_eq!(inventory.principal.as_deref(), Some("2000"));
        assert_eq!(inventory.sizes.len(), 2);
        let derived = inventory
            .sizes
            .iter()
            .find(|size| size.size_tag == "500")
            .expect("la copia derivata c'è");
        assert!(derived.derived);
        let original = inventory
            .sizes
            .iter()
            .find(|size| size.size_tag == "2000")
            .expect("l'originale c'è");
        assert!(!original.derived);
    }

    #[test]
    fn freeing_the_original_falls_back_to_the_derived_copy() {
        // Niki tiene solo la copia compressa dopo aver liberato l'originale:
        // "libera spazio" toglie `pages/` ma non la cartella della
        // digitalizzazione (restano manifesto e miniature) — il libro deve
        // continuare a dire quante pagine ha, non sparire.
        let root = temp_vault("derived-only");
        std::fs::create_dir_all(
            root.join(crate::vault::layout::PROVIDERS_DIR)
                .join("gallica")
                .join("v1"),
        )
        .expect("cartella della digitalizzazione");
        for index in 1..=10 {
            put_derived_page(&root, "gallica", "v1", "500", index);
        }

        let inventory = of_version(&root, "v1").expect("la digitalizzazione c'è");

        assert_eq!(inventory.principal.as_deref(), Some("500"));
        assert_eq!(inventory.principal_pages(), 10);
    }

    #[test]
    fn a_book_that_is_only_online_has_no_folder() {
        let root = temp_vault("remote-only");
        std::fs::create_dir_all(root.join(crate::vault::layout::PROVIDERS_DIR)).expect("radice");

        assert!(of_version(&root, "mai-scaricato").is_none());
    }

    #[test]
    fn the_side_file_weighs_but_is_not_a_page() {
        let root = temp_vault("sidecar");
        put_page(&root, "gallica", "v1", "2000", 1);
        let dir = root
            .join(crate::vault::layout::PROVIDERS_DIR)
            .join("gallica")
            .join("v1")
            .join(crate::vault::layout::PAGES_DIR)
            .join("2000");
        sidecar::append(
            &dir,
            &sidecar::PageRecord::not_served(2, None, 1_700_000_000),
        )
        .expect("riga");

        let inventory = of_version(&root, "v1").expect("la digitalizzazione c'è");
        let size = &inventory.sizes[0];

        assert_eq!(size.pages, 1, "il file di lato non è una pagina");
        assert_eq!(size.missing, 1, "e dice quante la biblioteca non serve");
        assert!(size.bytes > 5, "ma occupa spazio come tutto il resto");
    }

    #[test]
    fn the_same_work_under_two_libraries_is_found_anyway() {
        let root = temp_vault("two-providers");
        put_page(&root, "generic", "v1", "2000", 1);
        for index in 1..=5 {
            put_page(&root, "archive_org", "v1", "2000", index);
        }

        // Si tiene la più fornita: la chiave si deduce da dati che possono
        // essere già stati cancellati, quindi si guardano tutte.
        let inventory = of_version(&root, "v1").expect("la digitalizzazione c'è");
        assert_eq!(inventory.provider_key, "archive_org");
        assert_eq!(inventory.principal_pages(), 5);
    }

    #[test]
    fn two_libraries_with_the_same_number_of_pages_answer_the_same_way_every_time() {
        // Senza un criterio a pari conteggio la risposta dipende dall'ordine in
        // cui il sistema elenca le cartelle, che non è lo stesso su due macchine.
        let root = temp_vault("two-providers-tie");
        for provider in ["gallica", "archive_org"] {
            for index in 1..=3 {
                put_page(&root, provider, "v1", "2000", index);
            }
        }

        let inventory = of_version(&root, "v1").expect("la digitalizzazione c'è");

        assert_eq!(inventory.provider_key, "archive_org");
    }

    #[test]
    fn the_whole_vault_lists_every_digitisation_it_finds() {
        let root = temp_vault("whole");
        put_page(&root, "archive_org", "v1", "2000", 1);
        put_page(&root, "gallica", "v2", "2000", 1);

        let all = of_vault(&root);

        assert_eq!(all.len(), 2);
    }
}
