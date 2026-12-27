# Glossa — riferimento architetturale

Ultimo aggiornamento: 2026-09-13.

## Migrazioni: una volta applicate non si toccano

Il programma confronta l'impronta di ogni migrazione che ha eseguito: se il
file cambia, il database non si apre più e l'unico rimedio è ricostruirlo. Una
correzione a una migrazione già distribuita si scrive quindi in una migrazione
nuova, idempotente sui database che l'hanno già superata.

`src-tauri/migrations.lock` elenca nome e impronta di ogni migrazione; la prova
`migrations_are_frozen` confronta il lucchetto con i file e fallisce sia quando
una migrazione dichiarata è cambiata o sparita, sia quando ne compare una non
dichiarata. Aggiornare il lucchetto è legittimo per aggiungere una migrazione o nel consolidamento della beta privata autorizzato esplicitamente (vedi «Migrazioni»).

## Contesto e anteprime della pipeline (#489)

`PipelineConfig.workBrief` / Rust `work_brief` è l’unico contesto comune degli
LLM. La baseline include la colonna ed esclude Persona e override
lingua globali, senza conversioni semantiche o percorsi legacy. Le lingue non
stanno più nella pipeline: sono dell'opera (vedi «Lingue dell'opera» sotto).
Lettura, salvataggio e duplicazione includono la descrizione. Backup usa righe
e colonne dello schema corrente. Nome visibile «Contesto di traduzione» (campo `workBrief`, colonna `work_brief`): obbligatorio, mai vuoto — `DEFAULT_WORK_BRIEF` (inglese → italiano, come la vecchia coppia predefinita) nei default dello store e alla lettura di una riga vuota; l’editor non conferma un testo vuoto e il ripristino torna al predefinito. Template nel contesto `brief`;
contesti obsoleti non vengono riclassificati silenziosamente: la lettura
(`getPromptTemplates`) esclude le righe con contesto sconosciuto, le registra
nel log e ne restituisce i nomi in `skipped`, che lo store mostra in un avviso;
una riga sola non svuota più l’intero elenco. I tre template `persona` del
database di sviluppo sono stati riclassificati a mano in `brief` (correzione
dati una tantum, nessuna migrazione).

Regole per fase: le frasi della memoria si aggiungono solo a traduzione e Refine (`receivesMemory` in `engine.ts`, stessa regola nell’anteprima); il glossario sta una volta nelle regole del blocco statico, senza promemoria nelle istruzioni; intestazione del contesto `Translation context:`. La prova di equivalenza confronta con una copia della composizione precedente aggiornata con gli stessi cambi di testo voluti. Testi di sistema (`src-tauri/src/llm/prompt_texts.rs`): ogni testo del programma attorno ai prompt dell’utente ha id, predefinito e segnaposto obbligatori (`SYSTEM_TEXTS`); `render(config, id, values)` usa la sostituzione della pipeline se completa, altrimenti il predefinito; sostituzione dei segnaposto in un solo passaggio. Comando `prompt_system_texts` per l’editor. La baseline include `pipelines.prompt_composition` (JSON `{texts: {id: testo}, disabled: [id pezzo]}`, NULL = predefiniti) ↔ `PipelineConfig.promptComposition`; si copia nella duplicazione insieme a `coherence_prompt` (prima perso). I separatori fra pezzi restano nel codice, così i predefiniti producono gli stessi byte di prima. Categoria template `system`. Pezzi spenti: `promptComposition.disabled` con chiavi `fase:pezzo` (`translation`, `refine`, `format`, `audit`, `coherence`); `on()`/`when_on()` in `prompts.rs` li omettono; spenti i chunk vicini, si omette anche l’id del chunk. Elenco dei facoltativi in `SWITCHABLE_PARTS` (`promptParts.ts`). Composizione a pezzi (`src-tauri/src/llm/composition.rs`): `compose_stage_prompts`,
`compose_judge_prompts`, `compose_coherence_prompts` producono blocchi di `PromptPart`
con id stabile; `into_structured()` li concatena (la richiesta vera), `preview_parts()`
li restituisce all’anteprima nei comandi `preview_*_prompt` (campo `parts`). Anteprima e
invio coincidono per costruzione; prova di equivalenza byte per byte con la copia della
composizione precedente (`legacy_prompts_test.rs`). L’anteprima delle opzioni
(`PromptPreviewTab` + catalogo `promptParts.ts`) mostra per fase tutti i pezzi possibili
in ordine, con tipo (fisso/tuo/dati/automatico), luogo di modifica e motivo di assenza.
L’impronta di ripresa (`pipelineFingerprint`) include modelli, prompt
delle fasi LLM attive, prompt dell’audit, descrizione e parametri DeepL.
La linguetta Anteprima dello Studio è stata rimossa: il modo «Chunk aperto» di `PromptPreviewTab` usa `useChunkPromptPreview` sul chunk selezionato (o il primo). L’hook offre anche `preview-audit` e
`preview-coherence`: stessi input dell’esecuzione manuale (traduzione attuale; per la
coerenza blocco dei chunk vicini tradotti) tramite `preview_judge_prompt` e
`preview_coherence_prompt`; voci spente senza traduzione.

Traduzione/refine, audit e coerenza ricevono ruolo neutro, descrizione opzionale
e istruzioni proprie; nessuna coppia implicita anche con descrizione vuota.
Format resta isolato. Ordine system cacheabile immutato: static → blob →
istruzioni della fase. Lingua report dalla UI, fallback English. Fingerprint
comprende descrizione normalizzata e opzioni DeepL. La rifinitura `brief`
preserva il contesto senza aggiungere ordini specifici delle fasi.

DeepL usa solo `providerOptions.deepl.sourceLang/targetLang`; sorgente vuota
significa rilevamento automatico, destinazione obbligatoria. Input Tauri unico
`{text, deeplConfig}`. `build_translate_request` valida e compone il corpo sia
per HTTP sia per `preview_deepl_stage`, senza chiavi nella preview. Codici
dalle liste API; nessuna conversione euristica dei nomi lingua. Cambio coppia
scollega il glossario, cambio target azzera formality. Glossario richiede
sorgente esplicita e target.

`preview_stage_prompt`, `preview_judge_prompt`, `preview_coherence_prompt`
riusano i costruttori dell’esecuzione. Opzioni: richiesta completa iniziale,
costruzione per blocchi selezionabile per fasi LLM, messaggi audit/coerenza e
corpo DeepL. Segnaposto espliciti per testo, blob, memoria e risultato
precedente; non sono richieste storiche. Risposte superate ignorate.
`PromptMessage` unifica carta tenue/verde, espansione e copia integrale nelle
opzioni e nel chunk. Log mantengono le richieste effettive.
Anteprima diretta audit/coerenza nel singolo chunk ancora da completare.

Tutti i quattro ruoli restano nella configurazione; la modalità determina
`enabled`. Cambio modalità conserva prompt/modello/opzioni/profilo custom.
Sotto-tab inattive disabilitate. Editor pipeline con bozza locale e conferma;
applicazione modelli e rifinitura non salvano implicitamente. Coppia DeepL
sempre visibile in Generale, abilitata soltanto in DeepL.

## Home, Ricerca federata e Analisi

Tre posizioni distinte di `AppLocation`, ognuna con la sua voce nella barra a
sinistra (`WorkspaceRailNext`, che in fondo porta anche il menu generale
`ShellNavFooter`):

- `{ area: 'home' }`: la Home (`HomeArea` → `AppDashboard`), posizione di avvio
  (`homeLocation()`); la posizione non è persistita.
- `{ area: 'search', searchId?, query? }`: la Ricerca (`SearchArea` →
  `FederatedSearchArea`), voce singola sotto Home, fuori dalle aree. `query`
  arriva dalla casella della Home: la pagina la mette nella casella e la tratta
  come un invio su tutte le biblioteche (`allLibraries`); un indirizzo resta
  solo al riconoscimento. Subito dopo `query` è sostituita da `searchId` della
  ricerca creata (o tolta, per un indirizzo), così tornare sulla pagina non
  rilancia la ricerca.
- `{ area: 'analysis', view?: 'stats' }`: Analisi (`AnalysisArea` →
  `StatsDashboard`); senza `view` vale Statistiche. Le viste stanno nella barra
  come voci sotto Analisi (`ANALYSIS_VIEWS`), non come linguette dentro la
  pagina; Analisi e la vista aperta risultano attive insieme. Il filtro
  workspace delle Statistiche resta interno al componente.

Home e Ricerca condividono il titolo d'area (`AreaPage`). La variante `library`
porta solo `itemId` e `workspaceFilter`. Navigare non annulla lavori.

La ricerca è una sola (`FederatedSearchArea`): la ricerca singola per
biblioteca e il comando `discover_iiif` non esistono più. Nella barra in cima
stanno la scelta di dove cercare (`SearchScopeSelect`: tutte le biblioteche,
una sola, scelta personalizzata), la casella, avvio, criteri avanzati,
estensione e aggiornamento; criteri e fonti una per una sono la terza scheda
della colonna di destra, insieme a Fonti e storico. La scheda Fonti
(`SearchExecutionPanel`) è una riga per fonte — stato, nome, record ricevuti,
sito della biblioteca con le parole della ricerca (`ProviderSiteLink`, in ogni
stato; assente senza `siteSearch`), «riprova» dopo un errore, filtro sulla sola
fonte — senza pause, ripartenze né tentativi, che restano nel pannello dei
lavori; il comando «altri risultati» in fondo all'elenco rilancia in modo
`continue` tutte le esecuzioni concluse con `hasMore`. L'ordine dei risultati
(`utils/searchResultOrder.ts`) è pertinenza, anno, autore o titolo; la copia di
un'opera raggruppata si sceglie nella riga aperta.

Identificativi e indirizzi non passano dalla ricerca. Mentre si scrive,
`recognize_work` (sincrono, nessuna rete) interroga i riconoscitori di tutte le
biblioteche abilitate (`discovery::recognitions`): una forma forte vale sempre,
una debole solo se è una parola sola con almeno una cifra; il riconoscitore
generico (`ResolverKind::Generic`) vale solo per l'indirizzo IIIF diretto e solo
quando nessuna biblioteca ha riconosciuto l'indirizzo come suo. Ogni
riconoscimento è una riga «Apri su …» sopra i risultati; `open_work` risolve e
legge il manifesto (`open_recognized`), e l'opera compare come riga
aggiungibile alla Biblioteca. Un indirizzo completo si apre anche con Invio. La
risincronizzazione di un'opera usa lo stesso `open_work` sul manifesto
salvato. Il lavoro di ricerca arricchisce i risultati dai manifesti
(`search_provider` = `search::run` + `enrich_results`), come faceva la ricerca
singola, **tranne per Gallica**: l'SRU porta già autore e date, e la quota della BnF
ammette cinque manifesti al minuto. Anche
e-codices non si arricchisce: la pagina dei risultati ha già titolo, segnatura,
copertina e sommario, e venti manifesti da 100–400 KB portavano una ricerca a
49 s. Per le altre l'arricchimento tiene sempre quattro letture in corso
(`buffered`), non blocchi fissi da quattro.

**Perché un risultato è uscito.** Le parole (`matchTerms`) si evidenziano dove
compaiono (`ui/Highlighted`: identità dell'opera, dati della scheda aperta);
nessuna frase sotto la riga. `DiscoveryResult.match_hints` (sezione e testo
senza marcatori), mostrati come dati della scheda aperta, raccolgono quello che
la biblioteca dichiara: e-codices
(`found-in` + snippet), Bodleian (`snippet`), Cambridge (`highlighting`),
Institut (descrizione con `<em>`), Vaticana (righe di contenuto), Estense (il
campo che contiene le parole). `utils/searchMatch.ts` confronta le parole
(senza accenti, come inizio di parola, almeno tre lettere); se nessun dato della
scheda né alcun `match_hint` le contiene, la riga porta un'icona con la
spiegazione (su Gallica «solo nel testo delle pagine»).

**Frase esatta**: `Criteria.exact_phrase` (`serde(default)`), rispettato da chi
dichiara `SearchField::Phrase` (oggi Internet Archive, che la mette fra
virgolette); il pannello dei criteri dice quali delle biblioteche scelte la
rispettano.

**Pagine vuote**: una pagina completata con 0 risultati e `has_more` si
continua da sola dall'interfaccia (`emptyStreak`, al massimo 5 pagine vuote di
fila per biblioteca, una volta per esecuzione).

**Come cerca ogni biblioteca** (verificato il 28 settembre 2026):
- MDZ: `alma.all_for_ui all "<parole>" and alma.local_field_912=digit`; un blocco
  `diagnostics` dell'SRU è un errore, non uno zero.
- e-codices: le parole vanno com'erano (il sito le unisce in «o», le virgolette
  perdono parole in sezioni diverse), poi si tengono i risultati che le
  contengono tutte come inizio di parola; `iCurrentPage`, `has_more` dal pager,
  quindi una pagina filtrata può essere vuota con altre dopo.
- Estense: la ricerca è a frase; con più parole si chiede la più lunga
  (`size=200`) e si filtra su `sgtt`/`autn`/`pressmark`, paginando in locale.
- Vaticana `p=`, Bodleian `page` + `view.next`, Institut `perpage=20&page=`,
  LoC `c=20&sp=` + `pagination.next`: nessuna salta o ripete risultati.
- Internet Archive: i caratteri speciali di Lucene si proteggono; un errore di
  sintassi è `search_failed`, solo `[BACKEND_ERROR]` è `search_unavailable`.
- NLS: raccolte lette otto alla volta, JSON con virgole finali accettato.
- LoC e NLS restano fuori da «tutte» (`NOT_IN_ALL` in `SearchScopeSelect`).

Le pagine vuote non entrano nella cache HTTP delle ricerche: uno zero dovuto a
una risposta anomala resterebbe anche dopo la correzione.
L'avviso «N fonti non hanno risposto» apre la scheda Fonti. Il menu «dove
cercare» ha in fondo il gruppo «Solo sul sito della biblioteca»
(`siteOnlyLibraries`: `kind === 'library'`, `!supportsSearch`, `siteSearch` non
vuoto): la voce apre `providerSiteUrl(siteSearch, parole)` con
`useOpenExternal` e non cambia l'ambito; queste biblioteche restano fuori da
`allLibraries`.

La Home legge patrimonio, oggetti modificati, attenzione e fatti locali in
sezioni indipendenti: una lettura fallita non diventa zero e non cancella le altre.
Ambito workspace esplicito; il riepilogo lavori resta globale. La casella in
cima naviga a `searchLocation({ query })`; i risultati compaiono solo nella
Ricerca.
Sezioni richiudibili con comandi condivisi; grafico a barre degli stati dei lavori,
non una percentuale di completamento fra operazioni eterogenee.

Il registro delle biblioteche (`iiif::PROVIDERS`) è un record per fonte: rete,
riconoscimento, gestore di ricerca, capacità dichiarate e `site_search`, cioè la
pagina di ricerca della biblioteca sul suo sito con `{query}` dove vanno le
parole. Serve da via d'uscita quando la ricerca interna non basta — quello che
una biblioteca espone a un programma quasi mai è tutto il suo catalogo — e si
apre dai risultati vuoti, dai risultati di una sola fonte e dalla scheda di
un'opera senza indirizzo proprio. Un solo componente (`ProviderSiteLink`) per
tutti e tre i punti; l'assenza della pagina è
dichiarata dal record, non decisa dalla schermata.

I comandi sulla pagina vivono nella scheda (`OpenPageSection`), non nella barra
del visore: sono manovre sul deposito come lo scaricamento, e la barra resta per
la lettura. Il visore pubblica verso l'alto la posizione corrente con servizio
immagini e versione del formato, così la scheda costruisce da sé la richiesta a
qualunque misura.

**Di un'opera si tiene una copia a immagini sola, con un file per pagina.** Il
deposito resta strutturalmente capace di più cartelle di misura (`pages/<tag>/`),
ma nessun percorso ne crea più di una:

- riprendere una pagina a un'altra misura la **sovrascrive** nella cartella del
  libro — `keep_viewer_page` non rifiuta più un file già presente — e i pixel
  veri finiscono nella riga di lato, che è l'unica fonte onesta della misura di
  quella pagina;
- riscaricare il libro a un'altra misura sostituisce tutto: la conferma lo
  dichiara prima, e le cartelle vecchie si cancellano **a scaricamento
  riuscito** (`consolidate` in `CopiesSection`), non prima. `consolidate` scatta
  **solo** su un lavoro `download:<versionId>` arrivato a `completed` — non su
  `error`/`cancelled`, che prima cancellavano una copia buona già presente — e
  tiene la misura letta dalla **configurazione di quel lavoro specifico**
  (`sizeTagOfConfig`), non la preferenza corrente: cambiarla mentre il download
  era ancora in corso cancellava altrimenti la copia appena arrivata (17
  settembre);
- la ricompressione (`optimize`) riscrive le pagine **sul posto** a qualità più
  bassa senza toccare i pixel, e non produce più una copia in `derived/`. La
  ripresa non ricomprime due volte: la riga di lato porta
  `Note::Recompressed { quality }`. La promozione usa `std::fs::rename` anche
  quando il file di arrivo esiste già: su Windows lo standard di Rust passa
  `MOVEFILE_REPLACE_EXISTING`, quindi è già sicuro — nessun percorso alternativo
  necessario;
- togliere una pagina la **esclude** (`excluded_pages`): lo
  scaricamento la salta con l'esito `Excluded`, contato nell'avanzamento
  (`units.done` include le escluse: un libro con **tutte** le pagine escluse
  arriva al 100% e non fallisce, `finished()` distingue `present == 0` da
  «niente da chiedere perché è tutto escluso»), e chiederla di nuovo la
  riammette **solo a scaricamento riuscito** — prima veniva riammessa subito,
  lasciando la pagina segnata come tornata anche se la richiesta falliva. Un
  errore nel leggere le esclusioni dal database **ferma il lavoro**
  (`excluded_pages` propaga `JobError`): trattarlo come «nessuna esclusione»
  avrebbe riscaricato pagine tolte di proposito. `verify()` e il comando di
  scaricamento contano le escluse fra le pagine complete, con la stessa formula
  della riga di misura (`pages + missing + excluded >= expected`);
- una pagina può avere **più di una misura locale** sul disco — libri di prima
  del modello a copia unica — e `page_local_copies` le restituisce tutte:
  `OpenPageSection` le elenca ognuna con il proprio comando di eliminazione
  (`forget_page` con `sizeTag` esplicito), perché ometterlo cancella **tutte**
  le misure di quella pagina in un colpo solo (semantica del comando, non un
  bug: va passato sempre quando si intende una sola misura);
- la chiave di biblioteca passata ai comandi sulla pagina va **risolta**, non
  letta a caldo da `version.providerKey`: un'opera aggiunta prima che la chiave
  finisse nei metadati non ne ha una lì, e leggerla senza il ripiego su
  `versionProviderKey` (lettura dal deposito) fa leggere/scrivere sotto
  `generic` invece della cartella vera.

Il riallineamento con la biblioteca cancella le correzioni a mano **solo dei
campi che la biblioteca dichiara** in quella lettura: quelli che non dà — e le
note — restano.

La scheda dell'opera è un **template fisso**: tutti i campi di `SOURCE_FIELDS`
sono presenti sempre, vuoti compresi, e ognuno si corregge a mano con la stessa
riga (`SourceFieldRow`), che conserva il valore originale della biblioteca in
`source_field_overrides`. Il tipo di opera è una scelta fra valori fissi perché
i filtri del catalogo vi si appoggiano; i campi a più valori si scrivono su una
riga sola con `MULTI_VALUE_SEPARATOR`, la stessa costante con cui il servizio li
divide e li unisce. I gruppi oltre il primo sono richiudibili e il loro stato
sta in `uiStore.librarySourceGroups`, uno per tutta la Biblioteca.

La stessa regola vale per il riquadro «Biblioteca e catalogo»
(`SourceInfoSection`): biblioteca, identificativo, istituto che conserva,
pagina del libro e scheda di catalogo sono **cinque righe sempre presenti**, con
«—» dove la biblioteca non dà niente. Fino al 16 settembre 2026 le ultime tre
stavano in un blocco richiudibile chiamato «Dati tecnici» che compariva solo se
almeno una era piena: la sezione cambiava forma da una biblioteca all'altra —
esattamente ciò che il template fisso esiste per evitare — e il nome prometteva
più di quello che conteneva.

Dall'indirizzo del manifesto si torna alle pagine pubbliche della biblioteca
(`services/libraryLinks.ts`): scheda dell'opera e visore aperto su una pagina
precisa, oggi per Gallica — che numera le pagine da uno — e Internet Archive —
che conta i fogli da zero. È il percorso inverso del riconoscimento, e vale solo
dove la forma è stata verificata sul servizio vero: un indirizzo costruito per
analogia porta su una pagina che non esiste.

Il comando `read_iiif_manifest_text` restituisce il manifesto così com'è, con la
stessa cortesia di rete del resto e un tetto di 4 MB; `services/manifestSummary.ts`
lo legge nelle due versioni del formato (2: `sequences`/stringhe, 3:
`items`/etichette per lingua) e ne ricava titolo, descrizione, pagine, voci e
diritti. A schermo va quello, non il documento grezzo: il grezzo è a un click,
dal suo indirizzo.

La Biblioteca nazionale scozzese non ha un catalogo interrogabile utile: il suo
portale rifiuta le richieste automatiche, e il servizio del catalogo (Alma SRU)
risponde ma non collega i record alla copia digitalizzata. La ricerca gira
quindi sull'albero pubblico delle raccolte IIIF (`view.nls.uk/collections`),
letto una volta e tenuto in memoria per sei ore. L'Università di Glasgow
pubblica i manifesti (piattaforma Quartex) ma non offre né raccolta IIIF né
ricerca interrogabile: è dichiarata `DirectOnly`.

`federation/` riusa registry, adapter di ricerca, cache, cortesia e JobEngine.
Tabelle nella baseline (`0001_baseline_2_0.sql`): `search_runs`,
`search_executions`, `search_pages`. Una ricerca contiene criteri immutabili e provider; un job
`provider_search` acquisisce una pagina. Creazione ricerca/esecuzioni/job atomica
tramite `submit_transaction`; pagina e checkpoint si salvano nella stessa transazione.
Gli eventi `jobs:updated` invalidano gli snapshot solo dopo il commit.
Il client si sottoscrive prima di leggere; se arriva un evento durante la lettura,
la ripete. Snapshot di ricerca e risultati coerente nella stessa transazione.

Comandi: `create_search`, `list_searches`, `get_search_snapshot`,
`list_search_results`, `relaunch_provider_search`, `export_search_history`.
Pausa/ripresa/annullamento usano la coda esistente. Retry manuale, restart e
continuazione creano nuove generazioni; confronto sulla generazione corrente
impedisce doppi rilanci. I comandi generici non possono creare o ritentare questi
job senza il dominio. Le ricerche accodate/interrotte si recuperano in pausa,
anche se l’autoripresa degli scaricamenti è abilitata. Nessuna esecuzione ad app chiusa.

Ogni provider dichiara nel registro i criteri che interroga campo per campo
(`search_fields`, esposto come `searchFields`). `search::run` riceve i
`Criteria` interi: Gallica li traduce in CQL (`gallica_cql`: parole libere su
`gallica all`, titolo/autore/tipografo su `dc.title`/`dc.creator`/
`dc.publisher`, materiale su `dc.type` = `manuscrit`/`monographie`, anni su
`dc.date>=`/`<=`, forme verificate sul servizio il 25 settembre 2026); gli
altri ricevono `Criteria::words()`, cioè le parole libere oppure titolo, autore
e tipografo quando si cerca solo per campi. La chiave di cache della pagina è
l'intero JSON dei criteri (`contract=federated-v2`). Lato finestra
`matchesCriteria` non ricontrolla i campi che il provider ha già cercato; gli
altri restano post-filtri espliciti sui metadati: assenza/approssimazione resta
`unknown` (mostrato come «dati incompleti»), un'esclusione non si mostra. Materiale generico «text» non prova manoscritto
o stampato. Un match deve appartenere a una singola occorrenza completa.
Deduplicazione esclusivamente per manifesto identico; le occorrenze originali
restano conservate. Risultati virtualizzati; ordinamento per titolo su snapshot
integrato esplicitamente, distinto dal flusso in ordine di arrivo.

Raccolte escluse dalla selezione iniziale. L’estensione crea una ricerca sorella
con criteri identici e sole raccolte non già incluse. Nessuna importazione nel
catalogo senza azione esplicita. Le prove di consultabilità esistenti restano
limitate alle righe visibili.

Log strutturati `domain=federation`: creazione, avvio, cache, pagina salvata,
recupero, pausa, annullamento, errore e richiesta di rilancio, correlati da
searchId/executionId/provider/page. Mai criteri, URL o chiavi nei nuovi log.
Durata, conteggio e stato cache stanno nei dettagli del job; i fatti semantici
del suo ciclo di vita sono registrati dal motore. Console generale ancora #413.

Copertura di un'esecuzione (record ricevuti, pagine ulteriori) dalle colonne
`received`/`has_more` di `search_pages`, scritte quando la pagina arriva: elencare le ricerche non riapre nessun
payload. Gli eventi ravvicinati del motore si raggruppano in una sola lettura
(250 ms); le pagine di storico già lette non si rileggono a ogni evento, solo
la prima. Ogni comando di ricerca lascia una riga di log con comando, durata ed
esito, senza criteri né indirizzi.

La Biblioteca è tornata un'area unica con il solo catalogo
(`LibraryCatalogArea`): nessuna linguetta. La colonna degli scaffali sta a
destra, ha larghezza fissa e l'elenco prende il resto; non esiste più un pannello filtri
ridimensionabile a destra, che sotto una certa larghezza si chiudeva da solo e
ignorava il comando di riapertura (#484). Ogni contenitore intermedio di
un'area porta `min-w-0`: senza, le colonne non possono stringersi e comparivano
barre di scorrimento orizzontali.

Il quadro d'insieme della Home è fatto di riquadri con la stessa cornice
(`DashboardSection`), distribuiti su due colonne: avanzamento, ripresa,
attenzione e lavori. Le ricerche recenti non sono un riquadro: stanno nella
scheda Ricerche della Ricerca. Apertura e chiusura di ciascuno vivono in
`uiStore.dashboardSections`, persistito; i nomi interni restano `dashboard*`
per non toccare le preferenze salvate. Il filtro workspace della Home è stato
locale del componente e restringe solo patrimonio, ripresa e attenzione; i
lavori restano globali.

Backup dati versione 5: oltre alle ricerche, include annotazioni, provider
personalizzati, storico delle operazioni ed elenco degli artefatti. Le colonne
che citano righe assenti (chunk di un registro, lavoro di un artefatto) si
riscrivono a fine ripristino solo quando la riga esiste. Restano fuori i file
del deposito e le chiavi, che vivono nel portachiavi del sistema.
Prima di sostituire i dati, il ripristino verifica che ogni segmento di
trascrizione appartenga a un documento e ogni revisione al proprio segmento,
senza posizioni o numeri di revisione duplicati. Le tre tabelle di
trascrizione usano `INSERT` normale: un conflitto annulla la transazione
invece di far sparire una versione dalla cronologia.

Backup dati versione 4: snapshot atomico delle quattro tabelle correlate,
inclusi soltanto i job di ricerca. Il ripristino richiede ricerche ferme e mette
in pausa quelle non terminali; azzera dipendenze e riferimenti locali dei job.
Pulire lavori terminati non elimina i job referenziati dalle ricerche.
Lo storico si carica 50 ricerche alla volta; risultati delle vecchie esecuzioni
consultabili separatamente. Limiti residui elencati nella roadmap, non impliciti.

Questo documento descrive struttura corrente e invarianti tecniche. Decisioni di
prodotto in `PRODUCT_ARCHITECTURE_2_0.md`; regole visive in
`UI_DESIGN_SYSTEM.md`; lavoro residuo in `ROADMAP_2_0.md`.

## Stack e confini

| Livello | Tecnologia | Responsabilità |
|---|---|---|
| Interfaccia | React 19, TypeScript, Tailwind v4 | viste, interazione, stato locale |
| Stato globale | Zustand | stato condiviso tra viste; nessun dato canonico |
| Bridge | servizi TypeScript + comandi Tauri | validazione e conversione dei contratti |
| Dominio | Rust | rete, file, lavori, backup, LLM |
| Persistenza | SQLite, SQLx/rusqlite | dati canonici e stato dei lavori |

Le viste orchestrano i casi d'uso. La logica che accede a rete, filesystem,
credenziali o database risiede nel backend. I percorsi scelti dall'utente non
attraversano la webview: i dialoghi nativi vengono aperti dal backend.

## Avvio e database

1. `storage_config` risolve la cartella dati e il database. Cambiando cartella
   copia anche gli elenchi sincronizzati (`models/`, `languages/`).
2. SQLx applica le migrazioni prima della creazione dell'interfaccia.
3. `DbWriteCoordinator` serializza le scritture runtime che passano da moduli
   diversi.
4. Il frontend apre la stessa posizione tramite il plugin SQL per le letture e
   le operazioni già protette dai servizi esistenti.

SQLite usa chiavi esterne, WAL, `synchronous=NORMAL` e un timeout di 10 secondi.
La baseline della beta definisce lo schema completo per i database nuovi. Le
migrazioni applicate non si modificano: ogni cambiamento successivo riceve un
file nuovo.

Eccezione valida durante la beta privata, indipendente dal numero di versione:
senza dati distribuiti a terzi, i cambi di schema di questa fase vengono
consolidati direttamente nella baseline invece di aprire un file di migrazione
incrementale (coerente con «zero legacy» — vedi
`docs-dev/PRODUCT_ARCHITECTURE_2_0.md`).

Un cambio di baseline richiede di ricreare il database locale: si mette da parte
`glossa.db` con i suoi sidecar WAL/SHM ad applicazione chiusa, conservando
il deposito dei file scaricati, e si reimportano i progetti da un backup applicativo. Non è
un'autorizzazione a cancellazioni automatiche non annunciate, e non garantisce
che un backup prodotto da una baseline precedente sia importabile: prima di
consolidare si verifica di avere una copia dei dati e la strada per rimetterli
dentro.

**Condizione di uscita:** alla prima distribuzione destinata a utenti esterni la
baseline si fissa e vale di nuovo la regola sopra — ogni cambiamento riceve un
file di migrazione nuovo, la baseline non si tocca più.

Lo schema è un'unica baseline (`0001_baseline_2_0.sql`): include contesto e
composizione dei prompt nelle pipeline, lingue, varietà e note nelle opere e
nelle revisioni del corpus, e la portata della memoria di frasi. Il ripristino usa il backup applicativo;
il deposito dei file rimane separato e va conservato.

## Modello di prodotto

Biblioteca, Trascrizioni, Traduzioni e Analisi sono cataloghi globali. Un
workspace è un contesto operativo, non una copia dei dati.

Esistono due forme di appartenenza:

- traduzioni e trascrizioni hanno una casa unica, indicata sulla loro riga;
- fonti, glossari e memoria importata possono essere collegati a più workspace
  tramite `workspace_items`.

Le raccolte (`source_collections`, `source_collection_items`) sono etichette
sulle opere: appartenenza multipla, sempre reversibile, nessuna fusione di
schede. Le viste salvate (`library_saved_views`) conservano i filtri come JSON,
riletti in modo difensivo: una vista scritta quando i filtri erano altri resta
valida, i campi che non si riconoscono tornano neutri.

Il catalogo della Biblioteca si guarda per **scaffale** (`shelf`: tutte,
recenti, da scaricare, in trascrizione, non collegate, archiviate) oppure per
raccolta, poi si restringe con ricerca e **filtri rapidi** (`LIBRARY_FACETS`:
tipo, secolo, lingua, biblioteca, disponibilità, workspace), tutto in
`utils/libraryCatalogFilters.ts` e lato finestra. `facetCounts` conta i valori
di un filtro applicando tutti gli altri. Il secolo viene dal primo anno della
data (`utils/workYear.ts`). «Recenti» e l'ordine «aperte di recente» usano
`uiStore.libraryOpenedAt`, la data dell'ultima apertura di ogni scheda,
persistita con le preferenze e non nel database: è memoria di navigazione, non
un fatto dell'opera. La riga del catalogo porta `stage` (`none`,
`transcribing`, `transcribed`, `translated`), calcolato in una query sola da
`workStagesOfMany` (`services/workStageService.ts`): trascrizioni non nel
cestino legate alle copie dell'opera, verificate quando hanno pagine e tutte
approvate; traduzioni attive la cui origine è una copia dell'opera o una sua
trascrizione.

Vista (`libraryView`: elenco, copertine, tabella) e raggruppamento
(`libraryGrouping`, `utils/libraryGrouping.ts` sopra `utils/catalogGrouping.ts`:
secolo, autore, biblioteca, raccolta) sono preferenze persistite in `uiStore`. Il raggruppamento lavora
sull'elenco già filtrato e ordinato; un'opera in più raccolte compare in ogni
gruppo, e la scelta per intervallo segue l'ordine visibile, gruppi compresi.

Rileggere la scheda della stessa opera (`loadDetail` dopo un collegamento o una
correzione) non svuota `detail`: la scheda resta visibile finché arriva la
nuova lettura. Solo aprire un'opera diversa passa dall'attesa.

La scelta multipla del catalogo (`useCatalogSelection`) è stato della sola
finestra: si svuota cambiando scaffale o raccolta. I comandi sulla scelta
girano un'opera alla volta con le stesse azioni della singola riga
(`setCollection`, `toggleWorkspaceLink`, `setArchived`, `enqueueEntryDownload`
in `services/sourceDownload.ts`), con un solo messaggio d'errore alla fine. Il
trascinamento su una raccolta porta gli identificativi nel tipo
`application/x-glossa-sources`.

Le correzioni a mano ai dati di un'opera vivono in `source_field_overrides`,
come le correzioni locali ai glossari: il valore della biblioteca resta intatto
in `sources` e nei metadati della copia, e la lettura del catalogo applica la
correzione restituendo anche l'originale. Correggere con lo stesso valore
dell'originale non lascia una riga di correzione.

Il vincolo su `source_field_overrides.field` accetta tutti i **20 campi
anagrafici** (`SOURCE_FIELDS` in `src/types.ts`), non solo i 5 storici: motore
e database sono generici su ognuno, `getLibrarySourceDetail` e
`listLibraryCatalog` li applicano tutti con lo stesso passaggio
(`effectiveFieldValues`/`baseFieldValue` in `libraryService.ts`): la riga del
catalogo porta in `fields` tutti i campi già corretti, così elenco e scheda non
possono mostrare valori diversi della stessa opera. Quali campi abbiano davvero un comando di modifica a
schermo è una scelta separata, oggi limitata a titolo/autore/data/lingua — gli
altri sono in tab Info come sola lettura. I campi che arrivano come più valori
insieme (contributori, diritti, soggetti, provenienza, genere/forma, copertura,
opere collegate) si salvano come testo unico separato da ` · `, la stessa forma
già usata in visualizzazione.

`sources.kind` è solo la **natura fisica dell'originale** (manoscritto/stampa/
altro): il formato del file (IIIF/PDF/pagina web) vive per copia su
`source_versions.version_kind`, non è un fatto anagrafico dell'opera. Il campo
resta semi-libero (ogni biblioteca lo dichiara a modo suo, nessun enum chiuso a
livello di dato) e oggi non ha un comando di modifica a schermo: è un fatto
della biblioteca, non un dato che Niki corregge.

Un'opera della Biblioteca vive in due stati: `active` o `archived`. Archiviare
non tocca il deposito; rimuovere cancella subito la riga e le sue cascate.
Non esiste uno stato di cestino per le fonti: l'archivio copre il ripensamento,
una terza vista sarebbe solo da mantenere. Il catalogo legge tutte le opere in
una volta e nasconde le archiviate nei filtri di vista, non con una seconda
query.

`workspace_items.is_origin` registra dove nasce una risorsa condivisa. Le
correzioni locali ai glossari vivono in `glossary_entry_overrides`; non
modificano il glossario degli altri workspace. Archiviare un workspace nasconde
il contesto senza eliminare ciò che contiene. L'eliminazione applica una scelta
esplicita di spostamento o rimozione e non elimina le fonti condivise.

La posizione dell'interfaccia usa `AppLocation`, un'unione tipizzata distinta
dallo stato dei dati. Il workspace attivo non filtra implicitamente i cataloghi
globali. La scheda di un'opera è una posizione, non uno stato di pannello:
`library` con `itemId` apre la pagina dell'opera e conserva il filtro workspace
attivo, così tornare indietro non perde la vista da cui si veniva.

## Stato frontend

| Store | Contenuto globale |
|---|---|
| `uiStore` | posizione, pannelli, preferenze visuali |
| `workspaceStore` | elenco e workspace operativo |
| `projectStore` | progetti e pipeline |
| `pipelineStore` | configurazione ed esecuzione della pipeline |
| `chunksStore` | chunk, risultati degli stadi, contatore ridondante di consumo (token/costo/durata) per chunk |
| `operationLogStore` | log strutturato delle chiamate ai modelli (in memoria + persistenza) |
| `pricingStore` | override del listino prezzi, usati sia per la stima pre-traduzione sia per congelare il costo reale al momento della scrittura |
| `jobsStore` | snapshot della coda ricevuto dagli eventi backend |
| `sourceLibraryStore` | catalogo e dettaglio delle fonti |
| `libraryStore` | glossari e ambito di lettura |
| `transcriptionStore` | documento di trascrizione aperto (solo per il breadcrumb dell'header, stesso schema di `sourceLibraryStore.detail`) |

Gli store non duplicano il database. Oggetti e collezioni vengono aggiornati in
modo immutabile. Stato confinato a un componente resta locale.

`sourceLibraryStore.loadDetail` conserva l'identificativo dell'ultima opera
chiesta e scarta le risposte più lente: aprendo A e poi B, la risposta di A
sostituiva il dettaglio di B e l'attesa non finiva più.

**Tema.** `useIsDarkTheme` è l'unico calcolo di «tema scuro» (scelta
dell'utente o sistema, seguito anche mentre l'app è aperta): lo usano
`ThemeSync` (classe `dark` su `<html>`), l'accento e le evidenziazioni
applicati a runtime.

**Impostazioni.** Valgono per tutta l'app; quelle di un workspace stanno in
`WorkspaceSettingsModal`. `uiStore.settingsTab` (non persistito) ha otto
linguette, nella fila comune `TabStrip`: `appearance`, `library`,
`transcriptions`, `translations`, `models`, `languages`, `data`, `jobs`. Le
schede con argomenti diversi usano `SettingsSubTabs` (sotto-linguette in stato
locale): Aspetto (interfaccia, documento, evidenziazioni), Biblioteca (ritmi di
rete, biblioteche, immagini), Modelli (un provider per linguetta, provider
personalizzato, «Migliora prompt», prezzi), Dati (cartelle e deposito, cache di rete, backup). Ogni
scheda legge da sé i propri store; le scelte esclusive sono `SettingChoiceRow`
(`ChoiceDots` con il nome della scelta) o `Select`. La bozza di un profilo di
rete vive nella finestra e non nella scheda, perché la scheda si smonta
cambiando linguetta, e il profilo in modifica si ritrova dalla bozza al rientro.
Il controllo pre-avvio con problemi apre direttamente Modelli.

**Catalogo dei modelli.** `modelCatalogStore` tiene le voci in uso e le funzioni
sincrone di `models/catalog.ts` lo leggono. Parte dall'elenco incluso
(`models/bundled.ts`, un file per servizio in `models/data/`, stesso formato
dell'elenco sincronizzato) e `main.tsx`, prima del primo disegno, lo sostituisce
con quello salvato in `<dati>/models/<servizio>.json`, se è più recente. «Sincronizza modelli»
(`modelCatalogService.syncModels`): Rust (`model_catalog.rs`, tabella
`MODEL_SOURCES`) legge la chiave e scarica in parallelo l'elenco del servizio e
`https://models.dev/api.json`, di cui restituisce solo la sezione di quel
servizio; la chiave va solo lì, sempre in un'intestazione.
TypeScript valida e unisce (`models/sync.ts`), Rust salva con file temporaneo.
Se un passo fallisce non cambia nulla. Un modello è selezionabile se compare in
entrambe le fonti e non è una variante specialistica, una copia datata o un
alias. Per Gemini e DeepSeek un nome `deprecated` in models.dev è escluso: il
servizio lo accetta ma risponde con un altro modello. La data di chiusura viene
da OpenAI e, per i soli modelli `deprecated`, da Anthropic. Un
modello sparito, o arrivato alla data di chiusura, è non disponibile (`isEntryUnavailable`): non si propone, ma nome e prezzo
servono a configurazioni e storico. `isModelUnavailable` decide l'avviso
(`UnavailableModelNote`) in ogni scelta; `modelSelectOptions` tiene sempre in
elenco il modello configurato.

**Modelli attivati.** `modelSelectionStore` (localStorage) tiene per provider i
modelli con la spunta. `getOfferedEntries` è l'elenco completo, per generazione
(`models/order.ts`) e poi prezzo; `getSelectableModelIds` e
`getVisionCapableModelIds` ne danno solo gli attivati; `getDefaultModelId` è il
meno caro fra questi, proposto cambiando servizio. Al primo avvio
`initialiseModelSelection` attiva l'ultima generazione e i modelli in uso nel
database. Una sincronizzazione non attiva nulla. Ollama resta fuori: vale
l'elenco dei modelli installati.

**Parametri di una chiamata.** `models/callOptions.ts` è la sola fonte
per i quattro servizi con catalogo: da modello, lavoro (`ModelTask`) e scelta salvata ricava livello di
ragionamento e temperatura, uguali per interfaccia (`getModelTuning`) e
richiesta (`resolveCallOptions`, applicata nei servizi al momento dell'invio).
Il livello parte sempre esplicito, `none` compreso; la temperatura solo con
`none` o con modelli che non ragionano, mai con un modello che ragiona ma di cui
l'elenco non dichiara i livelli. OpenAI passa sempre dalla Responses API.
Un modello fuori catalogo non dichiara parametri.

Il backend traduce il livello nel formato del servizio:

| Servizio | `none` | Altri livelli |
|---|---|---|
| Anthropic | `thinking: disabled` | `thinking: adaptive` con `output_config.effort`; Claude 4.5 `enabled` con budget |
| Gemini 2.5 | `thinkingBudget: 0` | `thinkingBudget` |
| Gemini 3 e successivi | non ammesso | `thinkingLevel` |
| DeepSeek | `reasoning_effort: none` | `reasoning_effort` |

Gemini accetta la temperatura anche mentre ragiona, ma dalla 3.5 non si invia:
Google chiede di toglierla. Anthropic e DeepSeek ricevono come `max_tokens` il
massimo del modello (`outputLimit`), ragionamento compreso; senza dato vale il
calcolo sulla lunghezza del testo (Anthropic) o il valore del servizio
(DeepSeek). I token in uscita di Gemini si ricavano dal totale, che comprende il
ragionamento. `format_transport_error` toglie l'indirizzo dagli errori di rete.
Le richieste ad Anthropic, Gemini e DeepSeek sono verificate solo con test, mai
con una chiave reale.

Le opzioni stanno in JSON nel formato `ProviderRuntimeConfig`: fasi e
giudizio nella pipeline; `workspaces.memory_extractor_options` e
`workspaces.ocr_options`, `transcription_documents.ocr_options` (migrazione
`0004`, `NULL` = valori di partenza). «Migliora prompt» usa
`configStore.promptRefinement`, uno per tutta l'app (`usePromptRefinement`).

## Trascrizioni

Schema in `transcription_documents` → `transcription_segments` →
`transcription_revisions`, più `transcription_notes` per le note della pagina
(vedi «Note separate dal testo» nella sezione OCR) (baseline #211, non un modulo Rust: nessun comando
backend dedicato, come `translation_revisions`). `transcriptionService.ts`
scrive e legge direttamente via `dbService` (`execute`/`select`), stesso
pattern di `translationRevisionsService.ts`: revisioni append-only,
deduplicate per impronta del contenuto (`content_hash`), un segmento senza
`approved_revision_id` è in bozza, valorizzato è verificato — nessuna colonna
di stato propria.

Il testo si salva dopo 30 secondi senza modifiche, e subito lasciando la pagina.
Lo stato del salvataggio sta nella barra di stato, come per le traduzioni:
`useSegmentEditor` lo pubblica in `transcriptionStore.textSave` (stato, ora
dell'ultimo salvataggio riuscito, messaggio d'errore; `null` a Studio chiuso) e
`AppStatusBar` lo mostra con lo stesso `SaveIndicator` del progetto («da
salvare» = `dirty`). Il salvataggio manuale (dischetto nella testata del foglio,
rosso dopo un errore; Ctrl/⌘+S ascoltato sulla
finestra mentre lo Studio è montato, anche dentro il foglio) passa dalla stessa
coda di `save` e scrive una revisione senza nome; è spento quando il testo è
già salvato o il foglio è in sola lettura.
Ogni caricamento è legato all'indice di pagina che lo ha richiesto: una risposta
tardiva non può sostituire testo e storico della pagina ora aperta. Le versioni
consolidate sono le stesse revisioni con `consolidated_name` valorizzato: nessuna
copia del testo. Il nome si può cambiare o togliere. La pulizia esplicita dello
storico elimina solo le revisioni ordinarie precedenti, conservando quelle
consolidate, la corrente e la verificata. La cancellazione singola protegge
sempre le ultime due. Il riepilogo aggrega testo corrente, verifiche e uso OCR.

**Un segmento per pagina, non per documento.** `transcription_segments.position`
è l'indice di pagina del visore (0-based, lo stesso `currentIndex` che
`PageViewer`/`DocumentViewer` tengono già), non un contatore interno: cambiare
pagina nel visore cambia il segmento mostrato. Il segmento nasce solo al primo
salvataggio davvero (`transcriptionService.ensureSegment`) — sfogliare pagine
mai trascritte non lascia righe vuote nella tabella;
`getSegmentByPosition` è la sola lettura, senza crearne uno.

**`source_page_id` si risolve da sé (#220).** La riga in `source_pages`
esiste solo dopo che un lavoro di scaricamento ha letto il manifesto
(`record_pages` in Rust): un documento aperto prima di quel momento ha
segmenti con `source_page_id NULL`, anche se il visore mostra già la pagina.
`ensureSegment` colma il collegamento al primo tocco del segmento successivo
allo scaricamento — non un backfill una tantum, la stessa risoluzione si
applica a ogni chiamata, sia alla creazione sia su un segmento già esistente
con la colonna ancora vuota. **Non è un prerequisito dell'OCR** (vedi sezione
OCR più sotto): quel percorso usa direttamente `transcription_segments.position`,
lo stesso indice che il visore mostra, senza aspettare che un lavoro di
scaricamento sia mai passato di lì — una pagina vista solo in streaming, mai
scaricata, resta comunque leggibile. `source_page_id` serve altrove:
conservare l'identità della pagina logica anche dopo un nuovo download (resto
della roadmap). Un documento senza visore (nato da zero, non da una
digitalizzazione) resta su un solo blocco di testo, in posizione 0,
`source_page_id` sempre `NULL` — lo stesso codice, solo che la pagina non
cambia mai.

**Catalogo** (`TranscriptionsCatalogArea`): stesso modello della Biblioteca e
stessi pezzi (`ShelfItem`, `CatalogSearchField`, `CatalogViewSwitch`,
`CompletionBar`, `CommandBar`, `ui/catalogStyles.ts`,
`utils/catalogGrouping.ts`). `listTranscriptionCatalog`
(`services/transcriptionCatalogService.ts`) legge in una query tutte le
trascrizioni attive e archiviate di tutti i workspace, con pagine scritte
(ultima revisione con testo non vuoto), pagine verificate e ultima revisione;
l'opera arriva da `listLibraryCatalog` tramite `source_versions.source_id`,
quindi con le correzioni manuali e il totale di pagine della Biblioteca.
Scaffali, filtri rapidi (workspace, biblioteca, secolo), ordine e
raggruppamento vivono in `utils/transcriptionCatalogFilters.ts`; vista e
raggruppamento sono preferenze persistite (`transcriptionsView`,
`transcriptionsGrouping` in `uiStore`), il filtro workspace segue
l'indirizzo come in Biblioteca. «Verificata» vuol dire tutte le pagine
dell'opera verificate, o tutte quelle scritte se il totale non si conosce.
Rinomina (`renameDocument`) e archiviazione (`setDocumentStatus` con
`archived`) sono comandi di riga; il cestino resta `trashed`.

**Studio di trascrizione** (`TranscriptionsCatalogArea` + `TranscriptionStudio`,
#388): stessa convenzione della scheda opera in Biblioteca, non quella dello
Studio di traduzione — `AppLocation` porta `{ area: 'transcriptions',
documentId }`, e l'area stessa decide se mostrare il catalogo o la vista
concentrata, invece di un flag globale come `projectStore.currentProjectId`.
La Panoramica del workspace offre lo stesso ingresso, filtrato sul workspace
attivo, e crea il documento già dentro quel workspace. Il caricamento della
copia principale e dell'eventuale copia alternativa vive in
`useTranscriptionSources`; storico e metadati vivono in
`TranscriptionInspector`, separati dallo stato di salvataggio del testo.

**Struttura dello Studio.** `TranscriptionStudio` compone soltanto: lo stato
del testo per pagina (segmento, revisioni, bozza, catena dei salvataggi,
debounce, cambio pagina, salvataggio all'uscita) vive in `useSegmentEditor`;
verifica, ripristino, nomi, eliminazione e pulizia dello storico in
`useRevisionActions`; l'OCR in `useStudioOcr`; aggancio fra visore e testo,
richiesta di salto e cambio di copia in `useViewerSync`; larghezze e collasso
della colonna in `useInspectorLayout` (`INSPECTOR_WIDTH`, condivise con la
scheda opera); Ctrl/⌘+S in `useSaveShortcut`. Le parti visive sono
`StudioPageHeader`, `StudioViewerPane`, `StudioTextHeader`. I comandi della
copia (cambio immagini/PDF, sgancio) arrivano alla barra del visore come
elenco `ViewerCommand`, non come elementi già disegnati: sotto i 560 px la
barra (`useNarrowWidth`, una sola misura per barra e menu) li sposta nel menu
con i tre puntini insieme a «solo file locali» e «apri la pagina», così un
comando non è mai in due posti o in nessuno. `PagePendingOverlay`, mentre
copre la pagina, mette `inert` e `aria-busy` sugli elementi accanto nel suo
contenitore e li toglie quando sparisce.

**Intestazione**, quando il documento è legato a un'opera: stessa riga della
scheda opera in Biblioteca (icona, titolo e autore dell'opera, uscita verso
la biblioteca) — non il titolo scelto per la trascrizione, che identifica il
documento nel catalogo e nel breadcrumb ma non qui, per non mostrare due
titoli nella stessa schermata. Letta una volta per opera
(`getLibrarySourceDetail` + `listIIIFProviders`, tenuti in `bookInfo`), non a
ogni cambio pagina. L'unico comando della riga è il cestino della trascrizione:
scaricare, verificare, archiviare sono azioni sull'opera, non sul suo studio
di trascrizione — vivono già nella scheda opera. Un documento senza opera
collegata mostra il proprio titolo, come prima.

**Visore a sinistra** (#221, parte zoom/pan e cambio fonte — filtri visuali e
preset restano aperti): riusa `PageViewer`/`DocumentViewer`, già
scritti per la scheda opera in Biblioteca, invece di un componente nuovo.
`libraryService.getVersionForViewer(sourceVersionId)` legge `source_versions`
per sapere che tipo di copia mostrare (manifest IIIF o documento unico) senza
rileggere l'intera scheda dell'opera. Un documento senza
`source_version_id` — creato da zero, non da una digitalizzazione — mostra un
avviso al posto del visore: non è un caso di errore, è un documento che non
ha mai avuto una pagina da mostrare. `DocumentViewer` ha un `onPageChange`
in più (non serviva finché lo usava solo la scheda opera, che non tiene
niente per pagina): entrambi i visori lo chiamano solo a pagina disegnata
davvero, non alla sola richiesta.

Il testo si salva dopo 30 secondi senza modifiche; cambiare pagina o uscire
normalmente dallo Studio forza il salvataggio. Ogni operazione cattura pagina,
segmento e testo prima di entrare nella coda: una navigazione successiva non
può scartare la scrittura né applicarla alla pagina nuova. Le letture di pagina
usano un identificatore progressivo per ignorare risposte arrivate fuori
ordine. Il debounce controlla anche che il testo ritardato appartenga ancora
alla bozza corrente. Una chiusura forzata può perdere il testo in attesa.

A destra `InspectorShell` condiviso con lo Studio di traduzione e la scheda
opera, con schede OCR (#220 — vedi sezione dedicata), Storico, Riepilogo e
Metadati. Il Riepilogo (`transcriptionSummaryService.getTranscriptionSummary`)
usa le ultime revisioni di tutte le pagine e tutte le righe di esito OCR del
documento (`phase = 'end'`: `success` e `warn` sono letture pagate, `error` gli
errori); le stesse righe filtrate per segmento danno i dati della pagina aperta,
le revisioni passate allo Studio la divisione fra lettura automatica e mano.
Pagine rilette = letture riuscite − segmenti distinti. Segue il layout del
riepilogo traduzioni (`PanelSection`, `StatRow`).
La scheda Metadati mostra i campi grezzi che il segmento porta oggi
(posizione, etichetta, stato, numero di revisioni, `source_page_id`), utile
finché non si decide una presentazione definitiva. Il log dei costi OCR vive
altrove, nel cassetto in basso — vedi sezione OCR/HTR.
Lo Storico consente di eliminare su conferma una versione manuale vecchia,
mai quella corrente, verificata o OCR. Prima della rimozione i figli puntano
alla revisione precedente della versione eliminata, nella stessa transazione.

**Cambio fonte immagini/PDF.** Un'opera può avere entrambe le letture; la
copia con cui il documento nasce (`source_version_id`) resta "principale"
per sempre, l'altra — se c'è — è "secondaria". Le due non promettono la
stessa numerazione di pagina, quindi il calcolo in
`transcriptionSync.computeSyncState` (funzione pura, con le sue prove in
`transcriptionSync.test.ts`) decide se restano agganciate:

- sulla principale, sempre agganciate;
- sulla secondaria, solo per il PDF e la sequenza estratta da quel PDF se dichiarano lo stesso numero di pagine — per le
  immagini è `expectedPages` (già in `LibrarySourceVersion`, nessuna lettura
  in più), per il PDF è `versionInventory(...).document.pages`, il conteggio
  vero letto al momento dello scaricamento;
- un interruttore manuale stacca l'aggancio a prescindere, anche sulla
  principale — utile per curiosare una pagina senza spostare il punto in cui
  si scrive.

Staccati, il visore sfoglia per conto suo (i suoi eventi di cambio pagina
non toccano più `pageIndex`) e il testo si sfoglia con due frecce proprie,
sempre presenti nell'intestazione ma attive solo fuori sincronia — stessa
numerazione di sempre (0..N-1 del documento), comandata da altro. Tornando
in sincronia, il visore riceve un comando di salto
(`requestedIndex`/`requestToken`/`onRequestedIndexHandled`, stessa forma di
`focusQuery`/`focusRequestId` di `MarkdownEditor`) per riallinearsi alla
pagina che il testo sta mostrando. Il comando del cambio fonte vive nella
barra del visore stessa (`ViewerToolbar.extraControls`, proprietà opzionale
e retrocompatibile — nessun effetto sugli usi in Biblioteca).

**Scelta della copia alla creazione**: il documento creato dalla scheda di
un'opera prendeva sempre la copia primaria del catalogo (quasi sempre le
immagini, il PDF non è mai primario). `CreateTranscriptionDialog`, con un
`sourceId` in più, legge ora tutte le copie leggibili dell'opera e — solo se
ce n'è più di una — lascia scegliere da quale iniziare.

**Collegare un'opera creando da zero**: senza `sourceId` (comando "Nuovo
documento" in Trascrizioni) il dialogo mostrava solo il titolo, senza alcun
modo di legare il documento a un'opera dopo — un documento nato così restava
per sempre senza visore. Aggiunta una ricerca per titolo inline
(`listLibraryCatalog()`, filtrata lato finestra: lo stesso catalogo che la
Biblioteca tiene già tutto in memoria), facoltativa; scegliendo un'opera si
comporta come se `sourceId` fosse stato passato dal chiamante.

**Il cambio fonte non deve mai lasciare senza uscita**: se la copia scelta
non si apre (chiave della biblioteca mancante nei metadati della copia,
indirizzo non valido), i comandi del cambio fonte restano visibili anche
sulla schermata di errore — prima sparivano insieme al visore, perché
vivevano solo dentro la sua barra (`extraControls`), e non c'era modo di
tornare indietro. La risoluzione della copia secondaria usa ora
`getVersionForViewer`, la stessa della principale (letta dal deposito, non
dai soli metadati della copia — più affidabile).

**Pagina in caricamento o fallita**: `onPageStatusChange` (già di
`PageViewer`, aggiunto ora anche a `DocumentViewer`) segnala una pagina
richiesta ma non ancora mostrata, o appena fallita — stesso segnale che il
pannello Digitalizzazioni della Biblioteca usa già. Il numero di pagina in
alto segue subito quella richiesta; testo e storico restano quelli della
pagina precedente ma coperti da un velo con rotellina (o triangolo
sull'errore) e disattivati, finché il visore non conferma la nuova pagina.

`InspectorShell` ha due proprietà nuove, opzionali e retrocompatibili
(`headerHeightClassName`, `tabRowHeightClassName`, default gli stessi valori
di sempre): qui impostate a `h-12` per allineare intestazione e barra tab
alla stessa altezza della barra comandi del visore e dell'intestazione del
testo. Applicate anche alla scheda opera in Biblioteca (`LibrarySourcePage`),
approvato l'esito qui — non ancora allo Studio di traduzione.

## OCR/HTR (#220)

Un provider LLM già configurato per la traduzione legge l'immagine di una
pagina e propone un testo, che entra come revisione modificabile — mai come
verità finale.

**Schema** (consolidato in `0001_baseline_2_0.sql`, nessuna migrazione
incrementale — beta privata): `workspaces.ocr_default_{prompt,provider,model}`
(`TEXT NOT NULL DEFAULT ''`, vuoto = nessun default a quel livello),
`transcription_documents.ocr_{provider,model,prompt}` (`NULL` eredita dal
workspace). La misura dell'immagine OCR vive nelle impostazioni e nella
configurazione del lavoro, non in una colonna del documento.
`operation_logs.transcription_document_id` /
`transcription_segment_id` (`ON DELETE SET NULL`, mai `CASCADE`, stessa
regola di `chunk_id`: la cronologia dei costi non sparisce se il documento si
elimina).

**Livello LLM** (`llm/types.rs`): `StructuredPrompt.images: Vec<ImageAttachment>`,
sempre nel messaggio utente, mai in un blocco di sistema — romperebbe la
cache dell'intero prompt su Gemini e la coda cacheable su Anthropic/OpenAI a
ogni pagina. Ogni provider serializza a modo suo (`llm/providers/*.rs`):
Anthropic blocco `type: "base64"`, OpenAI `image_url` con data-URL (sia
Responses sia Chat Completions), Gemini `inline_data`, Ollama campo
`images` (base64 nudo, senza prefisso data-URL). Nessuna immagine ⇒ stesso
corpo di richiesta di prima, byte per byte — invariante coperto da test in
ogni provider. `llm/prompts.rs::build_ocr_prompt` compone un blocco di sistema
cacheable con il prompt in vigore così com'è, senza persona né istruzioni
editoriali aggiunte da Glossa (#501), così che un metodo editoriale non venga
contraddetto. Con le note separate (vedi sotto) lo precede il blocco fisso
`OCR_NOTES_FORMAT`, non cacheable: statico → documento, e il segno di cache sul
prompt del documento copre tutto il prefisso.
La cache segue da lì: `ocr::handler::ocr_provider_options` attiva la cache
Anthropic con durata di 1 ora (fra una pagina e l'altra c'è il controllo a vista,
e ogni lettura rinnova la durata gratis); OpenAI/DeepSeek ricavano
`prompt_cache_key` dal blocco, quindi una chiave per documento, come nella
traduzione; Gemini riceve `explicit_caching = false`, perché senza opzioni il
provider crea da sé una cache esplicita (a pagamento orario) sopra la soglia di
token, e resta sulla cache implicita del servizio.
Il messaggio utente porta immagine + testo fisso e neutro (`OCR_USER_MESSAGE`:
alcuni provider rifiutano un messaggio senza testo). **Nessun numero di pagina al
modello**: l'etichetta del manifesto è la numerazione stampata della
biblioteca («3» per la nona carta), non aiuta a trascrivere e confonde.

**Catena pagina → byte, mai costruita in Rust.** `transcription_segments.position`
è la posizione nel visore **da 0** (`PageViewer.currentIndex`), non
`ViewerPage.index`, che è l'indice di manifesto **da 1** — lo stesso di
`CacheRequest::Page.index`, dei file del deposito (`0001.jpg`) e di
`source_pages.position`. La conversione passa **solo** da
`transcriptionService.manifestIndexOf(position)`, sia per la pagina inviata
all'OCR sia per `source_pages`: confrontare `index === position` mandava al
modello la pagina precedente. `ensureSegment` ricalcola `source_page_id` a ogni
tocco (una copia mai scaricata non cancella quello che c'è), così un
collegamento sbagliato si corregge da solo. Coperto da test in
`ocrService.test.ts` e `transcriptionService.test.ts`. Il frontend, che ha già in mano il
manifesto aperto nel visore (`iiifViewerService.fetchViewerManifestWithRetry`
+ `pageSourceUrl`), congela una `CacheRequest::Page` completa (con
`remoteUrl`) dentro la configurazione del lavoro. Il gestore Rust
(`ocr::handler::OcrJobHandler`) la passa **inalterata** a
`httpcache::commands::bytes_and_source_of` (come `bytes_of`, più la
provenienza per il log), la stessa catena che il visore usa per
mostrare le pagine: deposito alla misura esatta → cache di rete → deposito a
misura più grande (ridotta al volo) → biblioteca remota. Una copia solo in
cache (mai scaricata formalmente, solo vista) è servita da lì, allo stesso
modo — l'OCR non chiede altro. `src/services/ocrService.ts` risolve solo
copie `versionKind === 'iiif_manifest'`: un documento unico (PDF) si legge
dalle sue pagine estratte (vedi «PDF importati dal computer»).

**Un prompt per documento** (decisione di Niki, 22 settembre 2026).
`transcriptionService.resolveOcrSettings(document, workspace)` è la sola
fonte: `document.ocr_prompt`, altrimenti il prompt del workspace, altrimenti
`DEFAULT_OCR_PROMPT`. Si modifica da una pagina qualsiasi e vale per tutte le
pagine di quel documento, per nessun altro; riusarlo altrove passa dalla
libreria dei prompt (`prompt_templates`, contesto `ocr`), da cui il workspace
carica anche il proprio punto di partenza (copia del testo, non riferimento).
Un testo identico al prompt di partenza si salva come `NULL`: il documento
torna a seguire il workspace invece di congelarne una copia. Provider, modello
e parametri vanno insieme: con `ocr_provider` valorizzato valgono tutti quelli
del documento, altrimenti tutti quelli del workspace. Personalizzare un documento
parte da una copia dei valori del workspace. I parametri risolti si congelano in
`OcrPageConfig.provider_options`; le regole di cache restano quelle di
`ocr_provider_options`. `DEFAULT_OCR_PROVIDER`/`DEFAULT_OCR_MODEL` (`openai`/`gpt-5.6-terra`)
coprono il caso di un workspace con le colonne vuote: fascia media di
proposito, il fondo del listino sbaglia abbastanza da sembrare rotto su una
pagina manoscritta.

**Note separate dal testo (#502, #503).** `workspaces.ocr_separate_notes`
(migrazione `0002`, acceso all'inizio) si congela in `OcrPageConfig.separate_notes`
al momento della messa in coda. Acceso: il blocco `OCR_NOTES_FORMAT` chiede
Markdown standard con ogni nota come nota a piè di pagina,
`[^n]: Tipo «passaggio» — testo`. Dopo la risposta `ocr::notes::extract_notes`
toglie segni e definizioni (lettore riga per riga, nessuna dipendenza Markdown
nel motore), riconosce il tipo in inglese o italiano (sconosciuto → `note`),
cerca il passaggio citato all'indietro dal segno e ne ricava la ripetizione
(`occurrence`, da 1). Nella stessa transazione `write_ocr_revision` scrive il
testo pulito e `replace_model_notes` sostituisce le note `origin = 'model'` della
pagina, anche con testo identico; le note `user` restano. La riga di fine
lettura del log aggiunge «N note, M non agganciate, K con tipo non
riconosciuto». Il confronto del passaggio (minuscole, solo lettere e cifre, un
solo spazio) esiste due volte, `ocr/notes.rs` e `src/utils/noteAnchors.ts`:
entrambe le suite leggono `src-tauri/src/ocr/note_anchor_cases.json`.

Le note vivono in `transcription_notes` (pagina, tipo, testo, passaggio,
ripetizione, origine, ordine), lette e scritte da `transcriptionNotesService.ts`.
Lo stato «agganciata / da riagganciare / della pagina» non si salva: passaggio
nullo = pagina; ripetizione non trovata nel testo corrente = da riagganciare.
Correggere una nota la rende `user`. Salvando un testo modificato a mano,
la ripetizione delle note agganciate si aggiorna seguendo il diff fra vecchio e
nuovo testo (`moveNoteOccurrences`, senza cambiare l'origine; `null` se il
passaggio non c'è più dove stava); vale anche per un ripristino dallo storico,
che scrive una versione `user`. Dopo una rilettura resta quella salvata.

**Interfaccia immagine OCR.** Dopo il prompt, la sezione «Immagine inviata» ha
solo i due pallini (`ChoiceDots`) nell'intestazione: nome della scelta e misura
dell'ottimizzata nel loro suggerimento, ricompressione, ripiego e ambito di
sessione nel suggerimento del titoletto.

**Immagine inviata** (`ocrImageSettingsService`, chiavi `app_settings`
`ocr_image_edge` e `ocr_image_mode`, nessuna colonna): globale, scheda
Impostazioni → Trascrizioni; nello Studio si cambia per la sessione (stato
locale, mai salvato nel documento). `optimized`: `CacheRequest::Page` alla
misura scelta (`OCR_IMAGE_EDGES`, default 2000), ridotta se più grande, **non**
ingrandita, ricodificata in JPEG a `optimize::DEFAULT_QUALITY`; se il deposito
ha solo una misura più piccola la catena la salta e riscarica. `local`: il
frontend aggiunge `localRequests` — la misura del libro scaricato
(`inventoryService.readableLocalSize`, la stessa scelta del visore) e quelle
che il visore chiede online (`wholePageAttempts`) — **senza** `remoteUrl`, quindi
mai rete; il gestore invia la prima trovata così com'è (`images::media_type_of`,
JPEG o PNG), altrimenti ripiega sull'ottimizzata e lo scrive nel log. Il
comando di lettura è un componente solo (`OcrStartButton`), nella scheda OCR e
nel `collapsedContent` del pannello chiuso. Il risultato si congela nella configurazione del lavoro alla messa
in coda (`ocrService.buildPageInput`): modificare il prompt dopo non altera un
lavoro già accodato.

Per Ollama, anche l'indirizzo configurato viene congelato nel lavoro: una
porta diversa da quella predefinita deve restare valida dopo una ripresa.

**Gestore lavoro** (`src-tauri/src/ocr/`, `JOB_TYPE = "ocr_page"`, registrato
in `jobs/commands.rs` accanto agli altri): `ResourceClass::LanguageService`,
`Recovery::Restart` (una chiamata interrotta a metà non lascia stato parziale
utile — le pagine già scritte non si ripetono comunque, grazie al checkpoint).
`resolve_provider`/`get_api_key` chiedono un `AppHandle` che `JobContext` non
dà: il gestore lo tiene come campo, come `federation::SearchJob`. Il campo
`pages: Vec<OcrPageConfig>` accetta fin da subito più pagine anche se
l'interfaccia v1 accoda solo la pagina aperta: il giorno che arriva la lettura
di un intervallo è la stessa forma con più elementi, non un gestore nuovo.

**Il checkpoint accumula.** È un JSON array dei `segment_id` già scritti e
**cresce** a ogni pagina: sovrascriverlo con la sola pagina appena finita
farebbe rileggere — e ripagare — tutte le precedenti alla ripresa dopo una
pausa o un riavvio.

Lo Studio aggiorna lo storico alla conclusione soltanto se il lavoro riguarda
il documento e il segmento aperti; una bozza non salvata non viene ricaricata
dal database. Una pagina resta in sola lettura anche nello stato `cancelling`,
finché il gestore non raggiunge il confine cooperativo e si ferma.

**Classificazione degli errori** (`classify_provider_error`): i provider
normalizzano i loro guasti nella forma `«<provider> API error (<status>):
<motivo>»`, da cui si ricava l'`ErrorKind` giusto — 429 `RateLimited`, 404
`NotFound`, 408 e 5xx `Transport`, 400/401/403 `Format`; nessun
codice di stato (connessione mai arrivata a destinazione) è `Transport`. Fa
eccezione il tempo scaduto di un servizio a pagamento, `TimedOut`: la richiesta
può essere già stata addebitata e la ripete solo l'utente.
Conta perché il motore lavori **ritenta solo** `Transport`/`RateLimited`/
`Throttled`: marcare tutto come `Format`, come nella prima stesura, significa
non ritentare mai, nemmeno dopo un limite di richieste al minuto o una
connessione caduta per due secondi. Una risposta vuota a una chiamata riuscita
è `Format`, non ritentata: il modello ha risposto, e di solito vuol dire che
sulla pagina non c'è testo. Il `Retry-After` dichiarato dal servizio
viaggia nel messaggio come marcatore `retry-after-ms=N` e viene riletto in
`JobError.retry_after`, dove vince sul calcolo esponenziale.

**Scrittura**: `ocr::revisions::write_ocr_revision` (TDD, prima del gestore)
replica in `rusqlite` le stesse regole di `transcriptionService.insertRevision`
— numero progressivo, impronta FNV-1a identica (due implementazioni
indipendenti, non un valore condiviso), append-only, deduplica sul testo
identico.

**Una lettura scrive più righe di log, non una.** `ocr::log::write_ocr_log`
scrive in `operation_logs` con `project_id`/`pipeline_id` `NULL` (primo punto
in cui Rust scrive quella tabella) una riga per fase, distinte da `phase`:
`start` (fornitore, modello, pagina), `image` (ottimizzata o copia locale,
larghezza×altezza reali, kB davvero inviati, provenienza: deposito, cache o
biblioteca), `prompt` (testo completo in `detail`, `detail_kind = 'prompt'`),
`end` (revisione scritta con il suo numero, oppure testo identico a livello
`warn`, oppure errore con motivo e se verrà ritentato). `meta` porta
il numero della pagina (posizione nel libro da 1, come nel titolo della
pagina nello Studio, non l'etichetta della biblioteca), che serve alla console per raggruppare senza una
colonna in più. `dbService.VALID_PHASES` accetta `image` e `prompt` oltre ai
valori della traduzione.

**Il costo si fissa alla scrittura.** Il listino vive solo in TypeScript: alla
messa in coda il prezzo in vigore (`currentPricing`, personale o di listino)
viaggia in `OcrPageConfig.pricing` e `ocr::log::cost_of` calcola `cost_usd` a
fine lettura, con lo stesso conto di `costForEntry`. Le righe senza costo (prezzo
ignoto, letture precedenti) si calcolano in lettura con il listino attuale.

**Token in cache nel costo (#501).** `ModelEntry.pricing.cachedInputRatio`
(facoltativo, solo dove il listino lo dichiara; non per Gemini) è il prezzo dei
token letti dalla cache come frazione dell'input. `costForEntry` lo prende
sempre dal catalogo, anche con un prezzo personalizzato. Semantica per servizio:
OpenAI, DeepSeek e Gemini includono i token in cache in `input_tokens`,
Anthropic no, quindi lì si sommano. Tutti i chiamanti passano
`cachedInputTokens`: log della traduzione alla scrittura, statistiche, Riepilogo
e log della trascrizione. Limite: i token di scrittura in cache di Anthropic
(`cache_creation_input_tokens`) non sono registrati, quindi il loro sovrapprezzo
non entra nella stima.
Una scrittura del log fallita restituisce `Storage` al gestore: il lavoro non
può risultare completato senza lasciare la riga di costo e di audit. Il
dettaglio conserva fino a 500.000 byte, come il log TypeScript.

**Log trascrizione, nel cassetto in basso — non nel pannello laterale.**
Speculare al Log traduzione, non fuso col pannello lavori: `AppStatusBar`
tiene un unico cassetto ridimensionabile la cui **prima scheda** cambia con
l'area aperta, mai le due insieme. `useStatusBarData` distingue un terzo
`kind: 'transcription'` (oltre a `'workspace'`/`'project'`), letto da
`location.area === 'transcriptions' && location.documentId` — prima del
controllo su `currentProjectId`, altrimenti un progetto di traduzione
rimasto "corrente" in memoria vincerebbe sull'area davvero aperta.
`BottomDrawer` riceve un `primaryTab: 'console' | 'transcriptionLog' | null`
invece del vecchio `showConsoleTab: boolean`: `'console'` dentro un
progetto, `'transcriptionLog'` dentro un documento di trascrizione, `null`
altrove — le schede Sistema e Lavori restano sempre disponibili, la prima
scheda no. `TranscriptionLogTab` riusa `ConsoleChrome` e `ConsoleToolbar`: ricerca,
filtri per tipo di riga (avvio/immagine/prompt/esito) e per livello,
raggruppamento per pagina, prompt inviato apribile riga per riga.

**Catalogo modelli**: `ModelEntry.supportsVision` dice se il modello accetta
un'immagine; `getVisionCapableModelIds` filtra la select OCR e
`providerSupportsVision` spegne in elenco i fornitori che non hanno nemmeno un
modello capace (oggi DeepSeek) — prima restavano scegliibili e portavano a una
chiamata destinata a fallire. Gli Ollama passano sempre: lista dinamica,
capacità non dichiarabile, la scelta è dell'utente.

**Segnale di lavorazione per pagina** (`useOcrPageActivity`): le pagine in
lettura si ricavano dai lavori in coda (`ocrPendingPagesOf` legge
configurazione e checkpoint), non da uno stato locale — così il segnale
sopravvive a un cambio di schermata e a un riavvio. La pagina aperta prende il
velo di `PagePendingOverlay` e resta in sola lettura; l'intestazione della
colonna di testo mostra una pastiglia con la pagina in lettura anche quando si
sfoglia altrove.

**Non ancora fatto** (v1 non li copre): comando "leggi intervallo di pagine"
in interfaccia, testo delle pagine vicine come blocco di riferimento
cacheable, lettura su documento unico (PDF), filtri visuali dell'immagine
prima dell'invio. Nessuno dei tre ha oggi codice a metà strada in attesa: il
lavoro sul testo di riferimento è stato rimosso perché nessuno lo calcolava.

## Pipeline di traduzione

**Catalogo delle Traduzioni** (`TranslationsArea`): stesso modello e stessi
pezzi del catalogo delle Trascrizioni (scaffali, ricerca, filtri rapidi, tre
viste, `CommandBar`, `CompletionBar`, `RenameField` comune in `ui/`).
`listTranslationCatalog` (`services/translationCatalogService.ts`) legge in una
query tutti i progetti di tutti i workspace con lingue, `updated_at` e i
conteggi dei chunk della **prima pipeline** (quella che `openProject`
apre): totale, tradotti (`chunk_status = 'completed'`), verificati
(`translation_locked = 1`). Scaffali (Tutte, Recenti, Da iniziare, In corso,
Verificate), filtri rapidi (workspace, coppia di lingue), ordine e
raggruppamento vivono in `utils/translationCatalogFilters.ts`; vista e
raggruppamento sono preferenze persistite (`translationsView`,
`translationsGrouping` in `uiStore`), il filtro workspace segue l'indirizzo.
Comandi di riga: rinomina (`renameProject`) ed elimina (`removeProject`, che
cancella davvero: i progetti non hanno archivio). `translation_origins`
registra il libro scelto alla creazione (`source_level`); il caso
`transcription` non è ancora scritto.

Creazione «da zero» (`CreateProjectDialog`): nome, workspace e file
facoltativo. Il file si legge alla scelta con `importTextFile` (errori mappati
da `importErrorMessageKey`, mostrati nella finestra; nulla si crea). Dopo
`createAndOpen` il file va in `uiStore.pendingImportFile` (non persistito):
l'editor montato lo consuma con `startImport`, la stessa via del comando di
import, e apre `ImportPreviewDialog`. Chiudendo l'anteprima il progetto resta
vuoto. Il libro di origine si sceglie con `SearchPicker` (titolo, copia sotto),
mai con un `Select` che si allarga al titolo più lungo.

**Lingue dell'opera.** Le lingue sono dell'opera (`projects`), valgono per
tutte le sue pipeline; `pipelines` non ha colonne di lingua. La baseline include
`*_language_variety` e `*_language_note` nelle opere. Ogni lato è un `LanguageChoice`
(`code` ISO 639-3 o null, `variety` Glottocode o null, `note`); `WorkLanguages`
vive in `pipelineStore.workLanguages`, caricato da `getProjectSource` e salvato
da `saveProjectSource`, `createProject` e `projectStore.updateWorkLanguages`
(`saveWorkLanguages`). Colonne vuote = non indicata. Elenco incluso in
`src/languages/data` (ISO 639-3 dal registro SIL, varietà Glottolog di livello
«dialect» collegate alla loro lingua ISO, nomi italiani da CLDR), rigenerato da
`npx tsx scripts/update-languages.ts`. Costruzione e unione stanno in
`languages/build.ts`, condiviso con «Aggiorna elenco lingue» (Impostazioni →
Lingue): il backend scarica le due fonti (`languages_fetch_sources`, fuori dai
limiti CORS), il frontend costruisce l'elenco, i codici spariti restano con il
segno «ritirato» (nominati, non più proposti) e il risultato si salva in
`<cartella dati>/languages/` (`languages_save`, scrittura via file temporaneo).
`loadLanguageCatalog` preferisce l'elenco salvato (`languages_read_saved`) e
ricade su quello incluso; caricato a richiesta come testo grezzo e validato
(`languages/catalog.ts`, `useLanguageCatalog`); `catalog.info` dice origine,
date, conteggi e ritirati. Interfaccia unica
`WorkLanguagesFields` in `ImportPreviewDialog` (colonna sinistra) e nella
finestra di `WorkLanguagesControl` (salva solo con Conferma; partenza vuota
proposta dalla lingua del libro con `matchLanguage`). Dopo ogni Conferma
`countProjectPhraseRelabels` e, se l'utente accetta, `relabelProjectPhrases`.
Estrazione delle coppie: `describeLanguageForModel` (nome inglese, varietà,
nota). Catalogo e Memorie mostrano i nomi con `useLanguageLabel`. Fatti di
provenienza: codici dell'opera.

**Studio di traduzione** (`components/translation/TranslationStudio`): si apre
quando `projectStore.currentProjectId` è valorizzato, **dentro**
`WorkspaceShellNext` come ogni altra area — la barra principale
(`WorkspaceRailNext`) resta. Con un progetto aperto la barra marca Traduzioni
come area attiva; ogni voce chiude il progetto (`closeProject`) prima di
`navigate`, e tutte si spengono mentre `chunksStore.isProcessing`: chiudere il
progetto sotto la pipeline svuoterebbe i chunk a lavoro in corso. Il
ritorno al catalogo (`leaveTranslation` in `App`) fa lo stesso e porta a
`{ area: 'translations' }`. Ogni uscita (ritorno, voci della barra, percorso
nell'`Header`, cambio di workspace, creazione di un workspace,
`openProjectInWorkspace`) passa da `projectStore.leaveProject`: aspetta un
salvataggio già in volo, confronta l'istantanea corrente con `trackedSnapshot`
e salva se diverse; se il salvataggio fallisce restituisce `false` e la
traduzione resta aperta con l'errore. `closeProject` resta la chiusura secca
(dopo l'eliminazione, o dove non c'è niente da salvare). Limite: la chiusura
della finestra non salva.

Salvataggio: autosalvataggio dell'intero progetto (`useProjectAutosave`, 1,2 s,
fermo durante la pipeline). Lo stato lo mostra `SaveIndicator` nella barra di
stato (suggerimento: ora dell'ultimo salvataggio e, dopo un errore,
`lastSaveError`; la barra è una regione `aria-live`, quindi si annuncia solo
l'errore). Il comando è `ProjectSaveButton` nella testata del foglio della
traduzione, o dell'originale con `paneFocus === 'source'`: spento senza
modifiche e durante la pipeline (motivo nel suggerimento), `danger` con
«Riprova» dopo un errore. Ctrl/⌘+S (`useKeyboardShortcuts`) a progetto aperto
vale anche dentro i campi e non mostra l'avviso di riuscita; senza progetto
salva solo le risorse linguistiche, fuori dai campi, come prima.

Memoria di frasi: `vec_save_locked_phrases` **aggiunge** e
basta (niente più cancellazione delle coppie del chunk); le lingue delle
revisioni le legge dal progetto (`text_languages::project_languages`, `und` se
non indicata), non dal chiamante. Una coppia si
toglie con `vec_delete_phrase_memory`. `vec_list_phrase_memory(workspaceId?,
chunkId?)`: senza workspace tutte le frasi. `vec_search_phrase_memory` ha
`allWorkspaces` e `sourceLanguage`/`targetLanguage` (lo Studio passa solo la
lingua di arrivo dell'opera; nessun filtro se non indicata), e restituisce la
provenienza (workspace di casa = quello della traduzione o dell'importazione,
`NULL` = senza workspace; `project_id`, `chunk_id`), mostrata da
`PhraseProvenance` con `usePhraseProvenanceLookup` (due letture in tutto).
`workspaces.memory_search_all_workspaces` è il campo del
globo nei Riferimenti (`ReferencesTab`, `updateActiveWorkspace`), non più nelle
impostazioni workspace. `ReferencesTab` ordina con `orderByCircle`
(`utils/memoryCircles.ts`): documento corrente, poi workspace, poi altrove,
dentro ogni cerchio per somiglianza; ogni riga (`ReferenceMatchRow`) porta
l'etichetta del cerchio e le lingue delle revisioni (`vec_search_phrase_memory`
restituisce `source_language`/`target_language`). La soglia ha passi di 0,01
con − e +.
Cambiare workspace, modello di misura, lingua di arrivo dell'opera o ambito
invalida i riferimenti selezionati anche a ricerca automatica spenta; con
ricerca automatica attiva ne avvia una nuova.

Risorse linguistiche: `LibraryPanel` usa `TabStrip`; Modelli aggiunge ricerca,
filtro OCR e `PromptTemplateForm` per creazione/modifica in posto tramite
`updateTemplate`. Un duplicato nome/ambito/flusso mantiene il modulo aperto
senza sovrascrivere un modello diverso. I modelli restano globali. La modifica
si apre nella propria voce; ricerca e filtri restano disabilitati finché la
bozza è aperta. Anteprima breve e lettura integrale non alterano il prompt.
`DictionaryEntryEditor` legge le coppie come testo; il più inserisce in cima
con focus esplicito. Modificare una voce aggiorna ancora la bozza nello store:
la spunta chiude l'editor, solo il dischetto persiste il glossario.

Memorie legge `listPhraseMemoryEntries(null)` per «tutti» e «senza workspace»,
senza dipendere dall’esistenza di workspace; filtro e ricerca restringono
anche l’esportazione. La lista affianca i testi; i dettagli di una sola voce
mostrano provenienza compatta, misure e tag. Apertura dei dettagli è stato locale,
non una modifica ai dati. `measuringId` distingue il calcolo embedding dalle
altre operazioni impegnate: accende la rotellina del solo comando interessato,
dopo la conferma, e si azzera anche in caso di errore. Durante correzione/testo o tag sono bloccati ricerca,
filtri e chiusura dei dettagli, così la bozza non viene smontata. Correggere la sola resa conserva le misure; correggere l’originale crea una revisione e ricalcola atomicamente tutti i modelli già presenti.
La ricerca richiede misure con modello, dimensioni e profilo compatibili.
Non esistono embedding senza modello né riferimenti esatti inseriti fuori
dalla graduatoria semantica. Le coppie salvate restano nella Memoria del chunk.

Glossari: il filtro globale usa i **collegamenti** (`listGlossaries(ws)`),
con provenienza dal legame `is_origin`; il filtro non modifica l’ambito di
lettura/scrittura delle voci, che resta canonico (`null`) nelle risorse generali.
Nel workspace ospite la scrittura usa `saveGlossaryEntriesAsOverrides`; il
termine originale resta in sola lettura e nuove voci entrano nel canonico.
La vista aperta dichiara risorsa, destinatari delle modifiche e ambito delle
nuove voci. `entriesWorkspaceMap` conserva l’ambito della bozza per glossario:
letture con ambito diverso ricaricano, le risposte superate si ignorano e
`saveAllDirty` conserva le correzioni locali. Chiudere dopo un salvataggio
fallito mantiene la finestra; scartare elimina le bozze dalla cache.

Chunk in lavorazione (`status === 'processing'`): il testo della traduzione
(editor o confronto) è coperto da `PagePendingOverlay` `tone="running"`
(«Traduzione in corso…»), che lo rende inerte; prima restava scrivibile e si
scontrava col risultato della pipeline. La colonna delle fasi è fuori dal velo.
I token di Ollama arrivano solo in `stageResults[stage].content`
(`appendChunkStageContent`); il foglio sull'ultima fase mostra
`translationDisplayText`, scritto a fine fase, quindi nella vista normale non
c'è testo che arriva man mano.

I comandi delle fasi (una per fase, confronto, coppie del confronto) sono una
colonna verticale nel margine destro della pagina (`DocumentPage.sideRail`,
`IconButton` xs con suggerimento a sinistra, ferma mentre il testo scorre): la
testata non cresce e resta alta come quella dell'originale. Il margine destro è
più largo su entrambe le pagine (`pr-11`), con o senza colonna.

Verifica: `translationLocked` resta il dato (e `translation_locked` la colonna),
ma in interfaccia è «verificata» — `CircleCheck` accanto al titolo del foglio
della traduzione, `success` quando acceso, spento con il motivo a chunk in
lavorazione o senza testo. Accanto, non al posto, l'etichetta ocra
«Sorgente modificata» (`translationStale`); il segno del pallino è
`editorial-warning`. `toggleChunkTranslationLock`, quando verifica, azzera
`translationStale`. Nessun lucchetto sull'originale: lo stato modificabile lo
dice la matita. I comandi spenti di fogli, colonna delle fasi, riga in cima,
riquadro di esecuzione e barra principale (`ShellNavItem.disabledReason`)
portano il motivo nel formato «Comando — motivo»
(`transcription.commandBlocked`). **Limite accettato** (Niki, 2 ottobre):
`translationStale` vive solo in memoria (non è in `translation_chunks`), quindi
riaprendo il progetto il «da aggiornare» si perde; non si aggiunge una colonna.

Storico del chunk (Revisione → Storico, `TranslationHistoryList`): legge
`translation_revisions` del chunk (`listTranslationRevisions`, con
`translations.approved_revision_id` per il segno «verificata»). Autori: `model`
(passata della pipeline e riscrittura dopo l'audit, non distinte: lo schema non
lo dice) e `human` (verifica con testo diverso, salvataggio manuale, ripristino).
Il salvataggio manuale è `projectStore.saveVersionNow`: `saveCurrentProject`,
poi `recordManualRevision` per ogni chunk di `unversionedChunks` (testo non
vuoto, non verificato, diverso dall'ultima versione). L'ultima versione per
chunk sta in `translationHistoryStore.latestText`, caricata all'apertura
della pipeline (`useLatestRevisionTexts`, una query) e aggiornata da
`insertRevision` stesso (`noteRevision`, che fa anche rileggere lo storico
aperto). Il dischetto è acceso se c'è da salvare **o** da versionare.
Ripristino = `updateChunkDraft` + versione manuale: nessuna riga si modifica o
si cancella (registro immutabile, voluto). Niente nomi né puntine: servirebbe
una colonna `consolidated_name`, rimandata.

Configurazione della pipeline (`document/ConfigDrawer`, `Dialog` aperto da ⚙ in
`PipelineSwitch` o Ctrl/⌘+,): eyebrow «Configura pipeline», titolo = nome della
pipeline (la rinomina resta in `PipelineSwitch`), `TabStrip` (`idPrefix`
`pconfig`) nella fila della finestra con il nome della linguetta accanto.
Linguette (`ConfigSection`): `settings` Generale (`SettingsTabPanel`: modalità
su `ChoiceDots`, coppia DeepL sempre visibile e attiva solo in DeepL, Descrizione comune con bozza/conferma), `translation` Fasi
(`TranslationTabPanel` → `StageCard` per fase + memoria di contesto in fondo),
`audit` Controllo qualità (`AuditTabPanel`), `memory` Memoria (`MemoryTabPanel`,
spenta con motivo in modalità DeepL; se era aperta si torna a Generale),
`glossary` (`GlossaryTabPanel`: assegnazione, termini, dischetto acceso solo con
modifiche, caricamento DeepL), `preview` (`PromptPreviewTab`, fasi su
`TabStrip`). `PipelineConfig` monta solo il corpo della linguetta aperta e il
velo comune `PagePendingOverlay` (`components/common`, lo stesso delle
Trascrizioni) durante la pipeline, che rende inerti i comandi coperti. Fase e
giudizio condividono `ModelSection` (fornitore, modello, lucchetto se
esistono traduzioni, ricarica Ollama, ragionamento e temperatura, opzioni
Ollama in `ProviderRuntimeEditor`, cache Anthropic); le regole di taratura
sono funzioni pure in `models/modelTuning.ts` e `models/callOptions.ts`. Ogni prompt pipeline (fasi, descrizione,
giudizio, coerenza) usa `PipelinePromptEditor` con `disabledReason`. I modelli di prompt salvati si applicano e si salvano da
`PromptTemplateMenus` (anche nell'OCR); si eliminano solo dalle risorse
linguistiche (`PromptTemplatesTab`). Nessuna spiegazione fissa: stanno negli `hint` di
`PanelSection`, `SettingRow`, `ToggleRow`. Footer: `IconButton` danger
«Azzera tutte le traduzioni» (`resetAllChunks`, conferma), spento con motivo.

Composizione: `TranslationStudioHeader` (`PageHeader` area traduzioni: nome con
`RenameField`, accessorio `titleAccessory`: separatore /, `PipelineSwitch` con menu scelta/creazione/rinomina/eliminazione e ⚙, tipo Semplice/Editoriale/DeepL come sola icona con `Hint`; a destra `WorkLanguagesControl` (coppia dell'opera e icona che apre la finestra; la coppia DeepL resta nelle opzioni della fase), `CommandRule`, poi importa, esporta,
risorse linguistiche del workspace, elimina), al centro `DocumentView` invariato salvo la fila
`ChunkStrip` («nn/nn», poi una finestra di 7 `ChunkDot` con il chunk
aperto fisso al centro: la fila intera trasla di `SLOT_PX` per posto, i
pallini fuori finestra restano montati per lo scorrimento ma con `tabIndex`
-1 e `aria-hidden`; frecce ±1 e ±7, rotella con ascoltatore nativo non
passivo), `StageStatusRow` (spie delle fasi del chunk aperto, aprono
`StageTraceDialog`) e la lente che apre `SearchTab` sotto la fila (regione,
non più linguetta; Esc dal campo la chiude), a destra `TranslationInspector`: `InspectorShell` con `beforeTabs`
per l'esecuzione (`PipelineSidebarRunSection` + `ChunkCostPanel`: una riga
stima/speso che con un clic apre a sinistra un `ClickPopover` con due
`CostTable`; il consumo viene da `summarizeChunkUsage`, che per ogni fase dà
`calls` = chiamate completate, non esecuzioni; il registro non segna a quale
esecuzione appartiene una chiamata) e cinque
linguette (Glossario, Memoria, Anteprima, Revisione, Documento) su un solo
stato, `uiStore.studioTab` (`TranslationStudioTab` =
linguette del chunk ∪ linguette del documento). `studioGroupViews` conserva
in memoria la scelta di ogni gruppo; `setStudioTab` registra anche la vista
lasciata aperta dai percorsi di navigazione esterni. Il primo ingresso in
Revisione sceglie Audit/Note in base alle segnalazioni, i successivi riaprono
la scelta dell'utente; una vista indisponibile usa il ripiego del suo gruppo.
Cambio e creazione pipeline sono bloccati durante `chunksStore.isProcessing`,
nel menu e nelle operazioni di `projectStore`; il cambio ricontrolla il blocco
anche dopo le letture asincrone, prima di sostituire configurazione e chunk.
Revisione (`ReviewTab`) è
una linguetta della colonna ma quattro valori di `studioTab` — `audit`, `notes`,
`sourceNotes`, `history` — mostrati come sottolinguette (`TabStrip`, linguette a icona con
nome e conteggio nell'etichetta, Audit spento con il motivo); `setStudioTab('notes')` da altri punti apre quindi Revisione
sulle note. Le note del testo (`SourceNotesList`) sono le note a piè di
pagina importate, in sola lettura. Memoria (`MemoryGroupTab`, colonna
`phraseMemory`) segue lo stesso schema con `references` e `memory`, Documento
(`DocumentGroupTab`) con `index`, `stats`, `coherence`; tutte e tre usano `SubTabsPanel` (fila `TabStrip` ferma, nome della sottolinguetta
accanto, un solo corpo che scorre). Le schede con barra fissa
sopra un elenco (Riferimenti, Memoria, Glossario, Indice) scorrono da
sé (`bodyScrolls` falso), le altre scorrono nella colonna. Aperta/chiusa e
larghezza restano `showInsightPanel` e `projectFlyoutWidth`; colonna chiusa =
solo traduci/stop. Le note aperte da altri punti (menu contestuale,
segnalazione dell'audit) usano `setShowInsightPanel(true)` + `setStudioTab('notes')`.

Il motore frontend coordina:

1. controllo di provider e modelli;
2. salvataggio dello stato;
3. assegnazione dei blob di contesto;
4. esecuzione degli stadi per chunk;
5. giudizio ed eventuale ciclo di riscrittura;
6. controllo di coerenza, quando richiesto;
7. salvataggio finale e registrazione dei fatti.

Ollama usa lo streaming. I provider cloud usano richieste non streaming con
timeout e gestione errori propri. DeepL segue un percorso dedicato.

Ogni prompt mantiene questo ordine:

1. regole statiche comuni;
2. blob di contesto assegnati al chunk;
3. istruzioni dello stadio corrente.

Il prefisso statico deve restare byte-per-byte stabile tra richieste compatibili:
spostare dati dinamici prima dei blob interrompe il prefix caching dei provider.
Gli stadi chiedono risposte strutturate e validano i campi prima di aggiornare lo
stato. Anteprima e registrazione mostrano il prompt effettivo, senza introdurre
una seconda sorgente di verità rispetto ai costruttori usati a runtime.

## Log operazioni e costi

`operation_logs` è un log strutturato per chiamata (traduzione/audit/coerenza),
distinto da `provenance_events` (fatti immutabili a più ampio raggio, vedi
sezione Provenienza). Provider, modello, token, costo e tentativi sono colonne
tipizzate — non un blob JSON libero — per permettere aggregazioni SQL dirette
(costi per modello/provider nel tempo, tasso di errore/retry per fase,
efficacia della cache).

Il costo di ogni chiamata viene calcolato e scritto una sola volta, al momento
in cui la chiamata finisce, con il listino prezzi (`pricingStore`) in vigore in
quel momento. Non va ricalcolato in lettura: un'analisi storica che usasse il
listino attuale per chiamate passate produrrebbe numeri sbagliati.

`translations` porta un contatore ridondante (token/costo/durata totali per
chunk), aggiornato in incremento — mai sovrascritto — nella STESSA
transazione della riga di log corrispondente (`saveOperationLogEntry` accetta
un `chunkUsageBump` opzionale). Le due scritture sono atomiche di proposito:
prima erano indipendenti, e un fallimento silenzioso di una sola delle due
disallineava il numero mostrato in UI dal dettaglio nei log senza nessun
segnale — trovato con una revisione avversariale dopo il primo giro di questo
refactor. L'aggiornamento del contatore avviene anche in memoria (store
`chunksStore`), non solo su disco, perché l'interfaccia lo mostra subito senza
attendere un ricaricamento del progetto.

`operation_logs.chunk_id` referenzia `translations(id)` con `ON DELETE SET
NULL`, non `CASCADE`: il salvataggio dei chunk esegue di routine una
pulizia dei chunk non più presenti, e un `CASCADE` cancellerebbe con essa
tutta la cronologia log del chunk rimosso. Con `SET NULL` il log resta
disponibile per analisi a livello progetto/modello, perde solo il riferimento
al chunk specifico che non esiste più.

## Jobs: viste e retention

Tre superfici distinte, due nature diverse. Il **System log** è log vero: righe
append-only su file, si filtrano, non si riscrivono dall'interfaccia. Il tab
**Jobs** e il tab **Log traduzione** sono viste su record di dominio (`jobs`,
`operation_logs`): righe di database che cambiano nel tempo, dove «svuota»
significa retention, non filtro di vista.

- `list_active_jobs`: vista operativa del panel — job non terminali più quelli
  conclusi nelle ultime 24 ore. Il panel nasconde in più i job che l'utente ha
  tolto dalla vista (`jobsStore.dismissed`): è stato di sessione, non retention,
  e un job che torna non terminale rientra da solo.
- `list_jobs`: storico completo, filtrato per stato, tipo e testo del messaggio
  e paginato, con il totale. Vive nella colonna destra della Home
  (`JobsHistoryList` dentro `InspectorShell`, larghezza e collasso persistiti in
  `uiStore`); la lettura analitica degli stessi dati (durate, tassi di errore,
  throughput) è materiale dell'area Analisi quando nascerà (#379), non un
  secondo elenco.
- `clear_finished_jobs`: elimina i job terminali, tutti o uno solo.
- `clear_matching_jobs`: elimina i job terminali che soddisfano gli **stessi**
  filtri dell'elenco (`store::JobFilter`, condiviso da elenco, conteggio ed
  eliminazione): «elimina quello che vedo» non può divergere da quello che si
  vede.
- La regola di cancellazione è data-driven — si tenta la `DELETE` e si salta chi
  viola una foreign key — non un elenco di `job_type` scritto a mano, che
  sarebbe rimasto indietro al primo tipo nuovo (traduzione #469, OCR #220). Oggi
  l'unico caso che resiste è il job di ricerca, referenziato da
  `search_executions`: morirà con la sua ricerca quando arriverà
  l'archiviazione delle ricerche.

La Home tiene in `uiStore` anche la disposizione dei riquadri
(`dashboardSectionColumns`: due elenchi, sinistra e destra; un id salvato senza
riquadro, come il vecchio `searches`, viene ignorato) e la geometria della
colonna dei lavori (`dashboardJobsWidth`, `dashboardJobsCollapsed`); le
Statistiche hanno la propria (`statsSectionColumns`) e il periodo scelto
(`statsPeriod`). `DashboardBoard` riceve la disposizione da chi lo monta. Il
riordino usa `@dnd-kit/core` e `@dnd-kit/sortable`; un riquadro nuovo nel codice
che l'ordine salvato non conosce compare in fondo alla colonna sinistra invece di
sparire, uno tolto dal codice si ignora.

L'elenco completo divide le righe per giorno di creazione (intestazione ferma in
cima) e filtra per esito e per tutti i tipi di job registrati
(`JOB_TYPES` in `JobsHistoryList`: scaricamento pagine e PDF, estrazione delle pagine dal PDF, ottimizzazione,
lettura OCR, ricerca, verifica del deposito). Un tipo nuovo va aggiunto lì, in
`JOB_TYPE_ICONS` e in `jobs.type.*` dei testi.

### Home e Statistiche: da dove vengono i numeri

I confini locali del mese e del calendario sono passati a SQLite come istanti
ISO con offset UTC. Le spese con prezzi mancanti non diventano zero né una
proiezione completa. Gli errori di fase registrano provider e modello; per lo
storico senza questi campi si usa l’avvio precedente della stessa fase,
chunk e pipeline. I conflitti dei glossari rispettano la coppia di lingue;
il confronto testuale usa lowercase Unicode indipendente dal locale.


Nessun contatore nuovo e nessuna tabella nuova: tutto è letto da dati già
registrati e calcolato nel frontend.

- **Home** (`AppDashboard`): «A che punto sei» viene da
  `workProgressService.loadWorkProgress`, che riusa i servizi dei cataloghi
  (pagine scritte sul totale atteso dell'opera; chunk tradotti sulla prima
  pipeline del progetto), aggiunge la previsione e, per le traduzioni, la stima
  a listino per finire; «Riprendi» unisce opere, trascrizioni
  (`recentTranscriptions`, ultima revisione scritta) e traduzioni; «Richiede
  attenzione» aggiunge ai chunk critici i job falliti di tutto lo storico (escluse le ricerche); la riga del
  mese viene da `statsService.loadMonthSummary`.
- **Statistiche** (`StatsDashboard`, letture in `useDashboardStats`, una per
  sezione con il proprio stato di errore): `statsService` legge storico delle
  chiamate (`operation_logs` con token, errori e `phase = 'retry'`), attività per
  giorno, lavoro per giorno lavorato (`loadDailyOutput`: una pagina nel giorno
  del suo primo testo, un chunk nel giorno della sua prima fase conclusa),
  parole per chunk, giudizi con il modello dell'ultima fase conclusa sul
  chunk, pagine OCR poi corrette a mano (ultima revisione `ocr` contro
  l'ultima `user` successiva, al massimo 200 pagine; il modello è quello
  del primo esito OCR riuscito dopo la revisione, sulla stessa pagina entro cinque minuti e prima di un’altra revisione OCR; errori e risultati invariati sono esclusi, perché la
  riga di log non porta l'identificativo della revisione), memoria delle frasi,
  lingue dei progetti, glossari (`loadGlossaryData`: glossari, voci, legami ai
  progetti, correzioni per workspace, testi della prima pipeline dei progetti
  legati).
- **Metodi** (`utils/statistics.ts`, generatore con seme fisso: stessi dati,
  stessi numeri):
  - *Previsione di completamento*: Monte Carlo sul lavoro dei giorni lavorati
    (ultimi 20, almeno 3): 5.000 corse estraggono giornate con reinserimento
    finché coprono quanto manca; mediana e 10°–90° percentile delle giornate.
    Niente data di calendario: non si sa quando si lavorerà.
  - *Costo per finire una traduzione*: `estimatePipelineCost` (la stessa stima
    dello Studio) sui chunk non completati della prima pipeline, con la sua
    configurazione e il listino; non dipende dallo storico. Chunk mancanti e
    configurazioni delle sei voci si leggono in due query complessive, senza
    caricare glossari e note.
  - *Costo per 1.000 parole*: stimatore a rapporto Σcosti/Σparole sui soli
    chunk completati nel periodo con costo registrato, includendo tutte le
    loro chiamate (i chunk tradotti prima che lo storico
    registrasse i costi restano fuori da numeratore e denominatore), intervallo
    bootstrap al 95% sui chunk, almeno 3.
  - *Qualità*: quota di buoni o ottimi con intervallo di Wilson al 95%; costo per
    chunk buono = spesa dei chunk giudicati con costo registrato / quanti
    di essi sono buoni o ottimi, almeno 3.
  - *Precisione OCR*: Character Error Rate = Σ distanze di Levenshtein (punti di
    codice dopo NFC) / Σ lunghezze del testo corretto, intervallo bootstrap
    sulle pagine.
  - *Tempi*: mediana e 90° percentile (quantili di tipo 7). *Affidabilità*:
    tentativi falliti (righe d'errore e «retry») / tentativi, Wilson al 95%.
  - *Glossari* (`utils/glossaryStats.ts`): un caso è una coppia chunk
    completato–termine presente nell'originale (parola intera Unicode, senza
    maiuscole, NFC); rispettato se la traduzione contiene una forma ammessa (la
    traduzione della voce o quella corretta nel workspace del progetto,
    alternative separate da «/» o «;»); voci nascoste nel workspace escluse;
    Wilson al 95%. Voci mai incontrate: mai trovate nell'originale di nessun
    chunk delle traduzioni legate. Conflitti: stesso termine normalizzato
    con traduzioni normalizzate diverse fra glossari.
  - *Spesa a fine mese*: spesa del mese / frazione di mese trascorsa, dal quarto
    giorno. Costo di una chiamata = `cost_usd` fissato alla scrittura, altrimenti
    `costForEntry` con il listino attuale; le chiamate senza prezzo noto escono
    dai totali e si contano a parte. La cache si mostra come quota dell'input.
- Il periodo filtra in memoria lo storico delle chiamate, letto intero una volta
  (serve anche alle previsioni); memoria, lingue, glossari e calendario (sempre
  26 settimane) non dipendono dal periodo.

La riga di un job è un solo componente (`JobRow`): pannello in basso ed elenco
completo la condividono, e cambia solo cosa fa il comando in coda — togliere la
riga dalla vista nel pannello, eliminarla dal deposito nell'elenco.

Nessuna cancellazione automatica e nessun tetto di righe, come per lo storico
delle operazioni.

## Log tecnico (debug, non i log operazioni)

Distinto da "Log operazioni e costi" sopra: quello è specifico per le chiamate
ai modelli linguistici (costi/token, visibile nel pannello Operazioni), questo
è il log tecnico generico per diagnosticare guasti. Finisce nel file scritto da
`tauri-plugin-log` (cartella log dell'app, rotazione a tre file da 5 MB) e si
consulta dentro Glossa nella scheda **Sistema** del pannello in basso (#413).

La scheda Sistema legge il file, non una seconda coda in memoria: comando
`read_app_log`, che scorre i file dal più recente all'indietro e applica alla
lettura livelli, testo cercato, prefissi di target e salto delle righe già
mostrate. Le righe delle dipendenze (`sqlx`, `keyring`, `hyper`, `reqwest`) sono
l'87% del file e restano fuori finché non si chiedono. Le origini del programma
(`federation`, `glossa_lib::*`, `webview`) si raggruppano in quattro aree lato
interfaccia (`src/components/console/logAreas.ts`): Biblioteca, Traduzione,
Lavori, Interfaccia. «Svuota la vista» agisce solo su ciò che è a schermo
(nasconde le righe fino a quella in cima in quel momento; il confine è la
riga, non l'orario, così restano visibili quelle arrivate nello stesso
secondo): il file non si
riscrive mai dall'interfaccia.

La scheda si aggiorna da sola: ogni 2 s, finché è montata, rilegge l'ultima
pagina (200 righe) e mette in cima solo quelle che precedono il tratto già a
schermo — il confine è il punto da cui la pagina letta ricalca, fino in fondo,
la cima dell'elenco, così due eventi identici nello stesso secondo restano
due righe;
il resto dell'elenco, comprese le pagine chieste con «carica le precedenti»,
non si tocca. Una rilettura partita prima di un cambio di filtro o di un
caricamento a mano si scarta (contatore di generazione), e lo stesso vale per
un caricamento superato da un altro. Nessun evento dal backend: il plugin di log non ne
emette, e rileggere la coda del file costa meno di un canale nuovo. Se chi legge
è sceso nell'elenco, la posizione si corregge dell'altezza delle righe arrivate
in cima. La colorazione dei dati (`logMessageTokens.ts`) prende l'oggetto JSON
che segue il nome dell'evento solo se è JSON valido; la preferenza
`systemLogHighlightData` sta in `uiStore`, persistita. Il comando del pannello
nella barra di stato apre sempre la scheda Sistema (`drawerTab: 'system'`, anche
predefinito); l'indicatore dei lavori continua ad aprire i lavori.

I messaggi del frontend arrivano nello stesso file solo da quando `log:default`
sta fra i permessi in `capabilities/default.json`: senza quel permesso le
chiamate del `logger` venivano rifiutate e restavano nella sola console del
browser.

- **Frontend**: `logger` in `src/utils/logger.ts` (`debug/info/warn/error`).
  `errorMessage(error)` legge il messaggio da un errore intercettato in un
  `catch` — stesso schema già in uso a mano in gran parte dell'app
  (`error instanceof Error ? error.message : String(error)`), incluso il caso
  dei comandi Tauri, che rifiutano con una stringa nuda, non un `Error`.
- **Backend**: crate `log` (`log::info!/warn!/error!`), stessa convenzione.
- **Convenzione**: il motivo tecnico vero va sempre in log, mai a schermo; il
  messaggio a schermo resta un testo tradotto fisso e generico, uguale per
  ogni causa tecnica (es. la ricerca in Biblioteca: qualunque libreria fallisca
  e qualunque sia lo stadio — richiesta, risposta, lettura — l'utente vede
  sempre lo stesso `dashboard.discovery.searchFailed`, il log riceve libreria,
  stadio e l'errore vero).

## Backend Rust

| Modulo | Responsabilità |
|---|---|
| `llm/` | prompt, provider, schema strutturato, streaming e cancellazione |
| `iiif/` | registry delle biblioteche, discovery, profili di rete e cortesia |
| `download/` | manifesto, calcolo misura, pagine, inventario e progresso |
| `httpcache/` | cache delle risposte remote e delle immagini mostrate |
| `vault/` | layout, validazione, verifica e cancellazione del deposito |
| `optimize/` | riduzione locale delle pagine già scaricate |
| `jobs/` | coda persistente e limiti per classe di risorsa |
| `provenance.rs` | eventi, revisioni e metriche derivate |
| `backup.rs` | backup completo del database e ripristino |
| `documents/` | import ed export dei documenti |
| `vector/` | ricerca vettoriale e memoria di frasi |
| `images.rs` | trasformazioni pure JPEG/PNG |

## Lavori persistenti

Un lavoro dichiara tipo, classe di risorsa e strategia di ripresa. Gli stati
sono `queued`, `running`, `pausing`, `paused`, `cancelling`, `cancelled`,
`completed` ed `error`.

Invarianti:

- gli stati terminali non accettano aggiornamenti tardivi;
- pausa e annullamento prevalgono su un nuovo tentativo;
- riaprire l'app non riavvia automaticamente un lavoro, salvo gli scaricamenti
  quando l'impostazione dedicata è attiva;
- il progresso viene pubblicato al massimo una volta al secondo;
- i limiti sono distinti per rete, CPU, disco, servizi linguistici e documenti;
- ogni avvio ed esito produce un evento di provenienza.

I lavori di scaricamento e ottimizzazione identificano la digitalizzazione nel
campo di configurazione. Operazioni che cancellano le sue pagine interrogano il
backend immediatamente prima di agire e vengono rifiutate se uno di questi lavori
è ancora attivo.

**Un lavoro per digitalizzazione, con la configurazione della richiesta corrente.**
Lo scaricamento usa l'identificativo `download:<versione>`, l'ottimizzazione
`optimize:<versione>:<misura>`: non se ne aprono due sullo stesso libro. Un
lavoro già in elenco viene quindi ritrovato, e qui la configurazione conta:

- se non è terminale e la misura chiesta è la stessa, si restituisce il lavoro in
  corso;
- se non è terminale e la misura chiesta è diversa, il comando **fallisce** con
  `download_in_progress:<misura in corso>`, che l'interfaccia traduce in un
  avviso leggibile;
- se è terminale, si usa `relaunch_with_config`, che riscrive la configurazione
  prima di rimettere in coda e azzera progresso e tentativi.

`relaunch_with_config` esiste perché `retry` riparte dalla configurazione
salvata: chiedere 3000 dopo aver scaricato a 2000 rilanciava il vecchio 2000
senza dirlo, e il comando sembrava non fare niente. Lo stesso vale per
l'ottimizzazione, dove un tentativo fallito lasciava la sua riga in elenco e la
nuova messa in coda urtava contro l'identificativo già in uso. Controllo e cancellazione mantengono lo stesso coordinamento
delle scritture usato dalla messa in coda, evitando nuove partenze nel mezzo
dell'operazione.

## Ricerca nelle biblioteche

Ogni risultato conserva **tutto** quello che la biblioteca ha risposto. I dati
con un significato stabile hanno un campo proprio in `DiscoveryResult`; il resto
va in `raw: BTreeMap<String, Vec<String>>`, con la chiave così come la nomina la
biblioteca e i valori sempre in elenco perché molti campi si ripetono. È un
deposito, non una struttura su cui costruire logica: quando un dato serve
davvero gli si dà un campo suo. `raw` viaggia fino a `source_versions.metadata`
quando l'opera entra in Biblioteca; risincronizzare dal manifesto **non** lo
sovrascrive, perché il manifesto non è una risposta di catalogo.

**Gallica** dichiara il numero di immagini dentro `dc:format`, in chiaro
(«Nombre total de vues : 588»), verificato coincidere con il servizio di
paginazione ufficiale. Misurato su 135 schede reali: 105 lo dichiarano, e i
manoscritti non lo dichiarano mai — per loro `dc:format` porta la descrizione
fisica, dove un numero di fogli non è un numero di vedute. Dello stesso blocco
si leggono ora anche i soggetti e `srw:extraRecordData`, da cui vengono
miniatura e collegamento **dichiarati** invece di quelli indovinati dall'ARK: per
i periodici il collegamento vero finisce in `/date`.

**Internet Archive** accetta `fl[]=*` e restituisce ogni campo indicizzato.
Misurato a regime su venti risultati: i venti campi di prima costavano 0,68 s e
12,6 KB, tutti costano 0,86 s e 43 KB. Si preferisce +0,24 s una volta per
ricerca a una richiesta per opera il giorno in cui serve un dato che non avevamo
chiesto.

Vaticana ed e-codices si leggono raschiando la pagina web: non c'è una risposta
strutturata da conservare, e `raw` resta vuoto.

## Scaricamento IIIF

Il flusso di una digitalizzazione è:

1. leggere o acquisire il manifesto;
2. determinare la regola di dimensionamento una volta per libro;
3. per ogni pagina, scegliere la misura dal manifesto e dalle capacità IIIF;
4. rispettare il profilo di rete dell'host;
5. validare il file in transito;
6. promuoverlo atomicamente nel deposito;
7. aggiornare file laterale, miniatura e progresso.

La misura richiesta è il dimezzamento dichiarato più vicino al tetto, sopra o
sotto. Se la misura viene rifiutata, la pagina a piena risoluzione viene
conservata senza ricompressione. Un errore di rete non diventa una pagina “non
servita”; solo i rifiuti definitivi 404/410 producono quella nota.

Il disco è la fonte di verità per le pagine. Ogni cartella
`pages/<misura>/` contiene `pages.jsonl`, dove l'ultima riga per indice registra
etichetta, dimensioni, byte, impronta e note. Un file senza riga resta valido ma
ha impronta ignota, quindi la verifica completa non lo dichiara corrotto.

Lo schema distingue tre livelli: copia digitale,
pagina logica e rappresentazione file. La pagina conserva posizione, etichetta
e canvas IIIF; il file conserva URL o percorso relativo, formato, dimensioni,
impronta, risoluzione e provenienza. Il file laterale resta l'inventario
operativo del disco; l'indice non sostituisce la verifica del deposito.

Manifest e PDF appartengono alla copia; immagini, miniature e derivati possono
appartenere a una pagina. La disponibilità complessiva resta sulla copia.
Trascrizioni e annotazioni future puntano alla pagina logica, non al file.

La riga di pagina logica (`source_pages`) è l'unica eccezione al principio
"nessuna riga per file": registra solo l'identità della pagina (ordine,
etichetta, canvas), letta dal manifesto a ogni lavoro di scaricamento e scritta
in modo idempotente (id derivato da copia e posizione). Non registra file: la
rappresentazione fisica resta solo su disco e nel file laterale, com'è per
tutto il resto del deposito. Riscaricare o ottimizzare una pagina non tocca
questa riga.

`getLibrarySourceDetail` espone ora anche `description` (colonna `sources`,
scritta all'aggiunta ma prima mai riletta), `pageUrl` e `providerKey` (nel
blob `metadata` di `source_versions`, stesso trattamento già in uso per
`catalogUrl`/`holdingInstitution`/ecc.): nessuna nuova colonna, solo campi
già scritti e non ancora selezionati/tipizzati sul lato di lettura.

Layout:

```text
<deposito>/
  .glossa-vault
  providers/<biblioteca>/<versione>/
    manifest.json
    document.pdf
    document.json
    pages/<misura>/0001.jpg
    pages/<misura>/pages.jsonl
    thumbnails/0001.jpg
  derived/<biblioteca>/<versione>/<misura>/
    0001.jpg
    pages.jsonl
  staging/<lavoro>/
```

Il deposito usa percorsi relativi e componenti convalidati. File parziali non
entrano nelle cartelle definitive.

`derived/` (2 settembre 2026) contiene le copie ricavate in locale
dall'ottimizzazione: stessa forma di `providers/.../pages/`, ma **mai** dentro
`providers/`, apposta — "libera spazio" cancella solo `pages/`, e una copia
compressa deve poter sopravvivere alla cancellazione dell'originale da cui è
nata (o viceversa). Il lavoro di ottimizzazione (`optimize::ImageOptimizationJob`)
legge una cartella di misura già scaricata e ne scrive una **nuova** sotto
`derived/`, mai in-place: la fonte non cambia mai. La "misura principale"
(`VersionInventory::principal`, usata per dire se un libro è completo) sceglie
sempre una cartella scaricata davvero quando ce n'è una, anche a parità di
pagine con una copia derivata — altrimenti un pareggio alfabetico
mostrerebbe come "scaricata" una copia che non lo è mai stata. Solo se
l'originale è stato liberato e resta solo la copia, quella diventa principale.
`vault::commands::free_version_size` libera **una sola** cartella di misura
(scaricata o derivata); `delete_source_files` (rimozione dell'opera) e lo
spazzino delle cartelle orfane coprono anche `derived/`.

### Il documento unico (#462, 16 settembre 2026)

Una digitalizzazione di tipo `pdf` è **una copia a sé**, non una misura della
copia a immagini: `document.pdf` sta nella cartella della versione, accanto a
`manifest.json` e a `pages/`, e se ne va solo con il proprio comando.
`document.json` tiene quello che il file di sistema non dice — indirizzo di
origine, byte, pagine contate, impronta, momento dell'arrivo — e vive accanto al
file invece che nel database, così cancellare la cartella non lascia righe che
parlano di un file che non c'è più.

Catena: `download::pdf::enqueue_pdf_download` (comando) mette in coda
`source_pdf_download`, gestito da `download::pdf::PdfDownloadJob` con la stessa
cortesia per host dello scaricamento a immagini. Il ciclo tiene il posto in
corsia per tutto il trasferimento — è una richiesta sola e lunga — scrive in
`staging/<versione>/`, valida con `integrity::FileKind::Pdf` (firma `%PDF-`,
`%%EOF` nella coda), sposta atomicamente e solo allora scrive la scheda.
`Recovery::Restart`: mezzo documento non serve a niente, e riprendere significa
rifare. La guardia `has_active_version_work` conosce anche questo tipo, così
eliminare file mentre arrivano resta impossibile.

Le pagine si contano dal file con `lopdf` (`count_pages`), a documento appena
promosso e fuori dal filo del runtime. Un documento protetto, malformato o oltre
i 512 MB resta senza conteggio: `pages: None`, dichiarato come tale
nell'interfaccia. **Quello che la biblioteca dichiara non vince mai** sul
conteggio del file, e la differenza non produce avvisi a schermo (decisione del
16 settembre 2026).

`VersionInventory` porta ora `document: Option<DocumentCopy>` letto dal disco;
`inventoryBytes` lo somma allo spazio della copia. `free_version_document`
cancella file e scheda e nient'altro. La verifica del deposito
(`vault::verification`) include il documento fra i file registrati, con
l'impronta della scheda.

**Da dove nasce la copia PDF.** Il manifesto della biblioteca dichiara le
rappresentazioni alternative dell'opera in `rendering` (stesso nome in
Presentation 2.1 e 3, cambia solo `@id`/`id` e la forma dell'etichetta).
`download::manifest` le legge in `Manifest::renderings`; `Rendering::is_pdf`
decide sul tipo dichiarato e, quando manca, sull'estensione dell'indirizzo.
Solo il `rendering` **di manifesto** conta: uno dichiarato su un canvas riguarda
quella pagina, e confonderli farebbe passare per «il libro in PDF» il PDF di una
carta sola.

Attenzione alla **posizione** del `rendering`: in Presentation 2.1 quasi nessuna
biblioteca lo dichiara sulla radice — sta sulla sequenza, che in quella versione
è l'oggetto «libro intero» (Wellcome, e-codices). Leggere solo la radice le
perdeva tutte, ed è il motivo per cui la prima versione non trovava mai un PDF.
Gallica non dichiara nessun `rendering`: lì lo stato è «non disponibile», e
resta tale finché non lo dichiara, perché indovinare l'indirizzo del PDF è
esattamente quello che questo modulo non fa.

`iiif::discovery::inspect_manifest` (che ha sostituito `probe_manifest`) fa un
GET con tetto di 2 MB e restituisce `ManifestFacts`: `openable`, `pages`,
`sample_pixels` (i pixel del primo canvas) e `document`. Una lettura sola
risponde alle tre domande che prima erano due richieste e una assenza. Oltre il
tetto resta `openable: Some(true)` con il resto ignoto. `facts_of` è la parte
senza rete, ed è dove stanno le prove.

**Nessuna attesa senza scadenza (16 settembre 2026).** Era il difetto peggiore
di questa catena, e si vedeva: una verifica partiva e non finiva più, e dietro
di lei si accodava tutto quello che riguardava quella biblioteca — aggiunta di
opere compresa. Due cause, entrambe corrette:

- `Gate::wait_in` aspettava il turno con `stop = || false`, cioè per sempre. Il
  raffreddamento di una biblioteca dura minuti. Adesso l'attesa ha una scadenza — `WATCHED_DEADLINE` 20 s per quello
  che l'utente sta guardando, `BACKGROUND_DEADLINE` 8 s per i controlli di
  sfondo — e chi non ottiene il turno **rinuncia**: `inspect_manifest` risponde
  «non verificato» invece di bussare senza turno.
- `Courtesy::take_seat` faceva `acquire_owned().await` senza mai riguardare i
  segnali: un posto tenuto da una richiesta lunga metteva in fila tutti, e
  nemmeno una pausa o un annullamento li liberava. Adesso il posto si aspetta a
  fette di `POLL_SLICE`, controllando fra una e l'altra se chi aspetta ha
  smesso. Vale anche per i lavori di scaricamento, che prima non rispondevano a
  «pausa» finché non ottenevano il posto.

Nella finestra la lettura passa da `useManifestFacts`, che ne fa **una per
biblioteca e manifesto per sessione**, condivisa fra le righe e con al massimo
due richieste insieme; `readManifestFacts` è la stessa cosa fuori da un
componente, con `fresh` per «rileggi davvero». Le righe di ricerca la usano solo
quando entrano nello schermo, e mai per un risultato che il catalogo dichiara
già senza riproduzione. Tre invarianti, e sono tutta la robustezza di quel file:
ogni richiesta finisce (scadenza di 35 s come rete di sicurezza sopra quelle del
motore), il posto in coda si rilascia una volta sola, e **solo una risposta
verificata si ricorda** — un guasto non marchia un'opera per tutta la sessione.

L'aggiunta di un'opera **non aspetta** la verifica: la lettura del manifesto
parte per conto suo e il catalogo si rilegge quando arriva. Aspettarla
significava tenere fermo un comando riuscito dietro a una fila di rete.

La copia si registra con `registerDeclaredDocument`: una riga `source_versions`
con `version_kind = 'pdf'`, l'indirizzo del documento e la chiave della
biblioteca nei metadati. La chiama l'aggiunta dalla ricerca, il riallineamento
(`resyncSource`) e il comando «chiedi alla biblioteca» nella scheda. È
idempotente sull'indirizzo, quindi ripeterla non crea doppioni. Finché la
biblioteca non dichiara niente, la riga del PDF resta con il suo stato («non
disponibile», «disponibilità non verificata»): un'assenza va detta, non taciuta.
Lo stesso vale nei risultati di ricerca, dove lo stato è sempre una delle tre
parole, mai il silenzio.

**Scelta della copia.** In Copie digitali i pulsanti del visore precedono i comandi della pagina aperta. All’apertura hanno precedenza le immagini leggibili; una scelta manuale prevale. Una versione IIIF con indirizzo remoto è selezionabile senza verifica preventiva della rete. Il manifesto acquisito per i metadati di un PDF importato non registra una versione IIIF remota. Le copie locali richiedono il documento oppure manifesto locale e almeno una pagina. Durante il primo controllo locale il selettore segnala la lettura del deposito. Se una rilettura fallisce conserva l’ultimo esito disponibile e lo dichiara nel suggerimento. Il PDF compare una volta per opera, con i comandi sul file. La sezione successiva raccoglie immagini estratte, comando e avanzamento dell’estrazione. Ogni digitalizzazione remota gestisce il download alla risoluzione richiesta; la sequenza estratta dal PDF gestisce il recupero dal file locale.

Rimozione dell'opera: `delete_source_files` cancella le cartelle di **tutte** le
copie del lavoro (le legge da `source_versions`): cancellare la sola copia di
catalogo lascerebbe il documento sul disco fino al passaggio dello spazzino
delle cartelle orfane. `delete_version_files` cancella invece una sola copia:
serve all'importazione di un PDF che non riesce a registrarsi in catalogo.

Lettura: `document_bytes` serve i byte grezzi (`tauri::ipc::Response`) con un
tetto di 256 MB, `open_document_externally` apre il file con il lettore del
sistema. Nella finestra, `DocumentViewer` disegna la pagina con pdf.js e la
mostra con OpenSeadragon, riusando `ViewerToolbar` — estratta da `PageViewer`
in questo giro, con le parti solo-immagini (miniature, solo-locale, uscita verso
la pagina della biblioteca) rese facoltative. Il percorso del deposito non
arriva mai alla finestra: si compone nel motore da chiave e identificativo,
entrambi convalidati come componenti di percorso.

**Pagine disegnate vuote, con i byte corretti** (si aprivano bene col lettore
del sistema): pdf.js decodifica JPEG2000/JBIG2 — compressioni frequenti nelle
scansioni — solo con moduli WASM dedicati (OpenJPEG, JBIG2); senza l'opzione
`wasmUrl` non li cerca nemmeno, cade su un ripiego JS che qui non risolve, e
la pagina non ha niente da disegnare. Console del browser: errore di
inizializzazione del decoder OpenJPEG. Fix: `wasmUrl: '/pdfjs/'` in
`pdfjs.getDocument()`, con i tre file `.wasm` copiati in `public/pdfjs/`
invece che importati con `?url` — quel percorso li comprimerebbe ognuno con
un nome diverso, mentre pdf.js li cerca con nomi esatti in una sola cartella.
La build di rilascio ha bisogno in più di `'wasm-unsafe-eval'` nel
`script-src` della CSP (`tauri.release.conf.json`), perché l'istanziazione
WASM lo richiede e quella build non ha la `'unsafe-eval'` più ampia della
build di sviluppo.

`PDFPageProxy.cleanup()` viene chiamato dopo aver prodotto il blob, così una
sessione lunga non trattiene le risorse decodificate di ogni pagina. pdf.js
restituisce lo stesso proxy per richieste contemporanee della stessa pagina:
`pdfDocument` serializza quindi i disegni per indice prima del `cleanup`,
evitando che la doppia chiamata di `StrictMode` liberi risorse usate dal
disegno ancora attivo. La rimozione precedente del `cleanup` non aveva
risolto le pagine bianche: la causa era il decoder WASM descritto sopra.

### PDF importati dal computer ed estrazione delle pagine

La scheda distingue il PDF locale, le immagini remote e la sequenza estratta. Il visore propone il PDF quando è sul disco e la sequenza estratta quando ha un manifesto locale. Il recupero in coda rispetta le esclusioni; il ripristino esplicito di una pagina rimuove la sua esclusione dopo la scrittura riuscita.


Un'opera può nascere da un PDF sul computer invece che da un manifesto remoto
(change OpenSpec `pdf-import`). `ImportPdfDialog` chiama
`pdfImportService.importPdfAsNewWork`: prima i file, poi le righe, così un PDF
non valido non lascia righe orfane.

- `pick_pdf_file` e `pick_manifest_file` aprono la finestra di sistema dal
  backend, che conserva il percorso in `PickedFiles`. L'interfaccia riceve solo
  numero e nome del file e passa il numero ai comandi di lettura e importazione.
- `import_pdf_document` (`pdfpages::import`) copia il file in transito, lo valida
  con `integrity::FileKind::Pdf`, conta le pagine con `count_pages` (rifiuta
  protetti, malformati e oltre 512 MB), lo promuove in `document.pdf` e scrive
  `document.json` con `importedFrom: "local_file"`. Il manifesto facoltativo si
  valida sulla sequenza dei canvas di Presentation 2/3, indipendentemente dai servizi Image API, e si conserva come
  `source-manifest.json` accanto al documento; `read_manifest_file` ne ricava i
  dati con `iiif::discovery::preview_from_manifest_bytes` e la biblioteca con
  `recognitions` sull'indirizzo dichiarato, senza rete.
- Cartella: con il manifesto quella della biblioteca riconosciuta, senza
  manifesto la chiave riservata `local_import`, che non è registrata fra le
  biblioteche e quindi non compare nella Ricerca.
- Righe: `sources` + copia `pdf` **primaria** con `source_url =
  glossa-import:<versione>` e i dati della biblioteca nel blob `metadata`. È
  l'unico caso di PDF primario: la primaria porta i dati dell'opera. I campi
  scritti a mano vanno in `source_field_overrides`; il manifesto caricato dopo
  (`importSourceManifest`) aggiorna i valori di base senza cancellare le
  correzioni, a differenza di `resyncSourceFromManifest`.
- `importPdfIntoWork` riempie la riga PDF dichiarata dalla biblioteca, se c'è,
  conservandone i metadati e registrando la chiave del deposito usata, o ne crea una non primaria.

**Estrazione.** `enqueue_pdf_extraction` crea, se manca, la copia a immagini
`<versione pdf>-img` (`iiif_manifest`, mai primaria, `source_url =
glossa-import:<id>`) e mette in coda `pdf_page_extraction` (`extract:<versione
pdf>`, `Cpu`, `Resumable`). Il gestore (`pdfpages::PdfPageExtractionJob`) apre il
PDF con `hayro` e disegna una pagina alla volta in `spawn_blocking`, alla scala
che porta la pagina alla larghezza dell'immagine incorporata più grande
(ripiego 300 dpi, tetto 10 000 px): nei PDF di Internet Archive sfondo e
inchiostro sono immagini separate, e solo il disegno le unisce. Ogni pagina
passa da transito e promozione in `pages/max/NNNN.jpg` (JPEG 90) con la riga in
`pages.jsonl` e la miniatura; la ripresa salta le pagine già presenti. A fine
giro scrive un manifesto Presentation 3 generato (un canvas per pagina del PDF,
etichette dal manifesto caricato solo a conteggi uguali, indirizzi
`glossa-import:`) e `expected_asset_count`. Le pagine non disegnabili finiscono
nell'errore `extraction_incomplete:<pagine>`. `has_active_version_work`
conosce il nuovo tipo su entrambe le copie.

Il limite di 512 MB vale prima della lettura in memoria, anche per un PDF già scaricato. Prima di scrivere la prima pagina il lavoro registra l’impronta dei byte nella cartella della sequenza. Ripresa, nuova importazione e nuovo download controllano la stessa impronta. Se differisce, o mancano prove sull’origine di immagini esistenti, Glossa conserva immagini e associazioni e segnala il problema. L’associazione successiva del manifesto e la pubblicazione finale dell’estrazione serializzano la scrittura delle etichette, mantenendo identificativi, ordine e dimensioni dei canvas.

Il catalogo usa il PDF primario per i metadati e il conteggio del documento, e l’inventario della sequenza per le operazioni sulle immagini. Un PDF importato presente sul disco rende l’opera disponibile anche prima dell’estrazione. Lo Studio conserva il collegamento della trascrizione al PDF e risolve la sequenza estratta dello stesso documento per l’OCR quando trova il manifesto locale e almeno una pagina.

**Nessuna rete.** Lo schema `glossa-import:` blocca la rete in un punto solo per
i byte di pagina (`httpcache::commands::resolve` risponde `page_not_local`) e
nei comandi che contatterebbero una biblioteca: `inspect_manifest`, `open_work`,
`enqueue_source_download`, `enqueue_pdf_download`. Nella finestra la scheda non
offre riallineamento né scaricamento per queste copie, e l'OCR controlla con
`hasLocalPage` che la pagina sia sul computer prima di mettere in coda
(`pageNotExtracted`); sul solo PDF il comando dice `needsExtractedPages`.

### Riconoscimento e ricerca per biblioteca

Il riconoscimento (`iiif/resolvers/`) porta segnatura, identificativo o
indirizzo al manifesto senza toccare la rete, e dichiara quanto è sicuro:
`Strong` quando la forma è inequivocabile, `Weak` quando somiglia a un testo di
ricerca. Le biblioteche `SearchFirst` usano solo i riconoscimenti sicuri, e il
riconoscimento incerto resta come ultima risorsa quando la ricerca non trova
niente.

La ricerca (`iiif/search/`, un file per biblioteca) è per biblioteca: Gallica
dal suo servizio SRU, Vaticana ed e-codices dalle loro pagine di ricerca. Gli indirizzi dei servizi
sono un valore iniettabile, così le prove li puntano a un server finto. Il
riferimento di comportamento è Scriptoria
(`resolvers/{vatican,gallica,ecodices}.py` e i rispettivi `search/`), adattato:
niente librerie di regex né di parsing HTML.

### Gallica attraverso `openapi.bnf.fr`

La BnF tiene due ingressi: `gallica.bnf.fr` è il sito per il browser e risponde
403 ai programmi; `openapi.bnf.fr` è il servizio per i programmi, senza chiave.
Glossa interroga solo il secondo; il primo resta nei collegamenti aperti nel
browser. Indirizzi, quote e misure stanno in `iiif/gallica.rs`.

- **Riconoscimento:** ARK, identificativi e indirizzi di entrambi gli host
  portano allo stesso manifesto Presentation 3 sul servizio. Anche il confronto
  fra opere riconosce lo stesso ARK sui due host.
- **Chi chiede:** `client_for` presenta Glossa con il proprio nome. Le altre
  biblioteche mantengono il client della ricerca.
- **Quote:** ogni servizio ha la sua finestra di cortesia (`courtesy_key`):
  ricerca 10 richieste al minuto, manifesti 5, immagini IIIF 85 e 12 MB,
  immagini pronte 50. La somma resta entro le 150 comuni. Il ritmo scelto nelle
  Impostazioni può solo rallentare. Un 429 ferma la finestra per il
  `Retry-After` dichiarato.
- **Rifiuto:** un 403 è `ErrorKind::Refused`, codice `library_refused`. Non si
  ritenta e per dieci minuti nessuno interroga quel servizio; ricerca, apertura,
  visore, scaricamento e OCR mostrano la stessa spiegazione. La verifica di una
  riga dei risultati resta «non verificato».
- **Pagine intere:** il servizio dà al massimo 1500 pixel di larghezza a misura
  esplicita, oppure metà della scansione con `max`. `whole_page_token` sceglie la
  forma con più pixel entro il tetto; `pageSourceUrl` applica la stessa regola
  nella finestra. Una larghezza oltre quella della scansione riceve 400. L'inventario riporta i pixel della pagina più grande ricevuta.
- **Zoom:** i tasselli chiedono sempre misure esplicite e arrivano alla
  risoluzione della scansione. Le pagine non si ricompongono dai tasselli.
- **Risultati:** nella riga chiusa di Gallica il manifesto non si legge; si legge
  all'apertura della riga, per non consumare la quota.

### Se un risultato si apre davvero

Un catalogo elenca anche materiale che non ha una riproduzione. `DiscoveryResult`
porta `openable: Option<bool>` con tre stati non intercambiabili: `None` è «non
controllato», `Some(true)` è un manifesto letto, `Some(false)` si scrive **solo**
quando la biblioteca risponde 404 o 410. Qualunque altro esito — 429, 503, rete
caduta, JSON illeggibile — è `ManifestFailure::Unknown` e lascia il valore
com'era: un servizio fermo riguarda oggi, non l'opera.

L'arricchimento dei risultati (`iiif/discovery/manifest.rs`) registra l'esito
gratis, perché il manifesto lo apre comunque per prendere copertina, titolo e
autore mancanti. Per i risultati già completi il manifesto non si apre, quindi
resta `None`: lì interviene il comando `probe_manifest`, una richiesta HEAD in
corsia `Lane::Thumbnail` tramite `Gate::wait_aside`, che non ruba mai il posto
alla pagina che l'utente sta guardando.

Il frontend lo chiede solo per le righe entrate nello schermo, due alla volta,
senza ritentare, e tiene gli esiti per tutta la sessione. Un esito negativo
**segna la riga, non la nasconde**: la scheda bibliografica resta un dato vero.

## Risultati delle prove di rete

Questi valori derivano da prove reali svolte nell'agosto 2026 e dal confronto
con Scriptoria di settembre 2026:

- un 403 sui servizi misurati indica spesso eccesso di richieste; viene
  ritentato con raffreddamento condiviso per host;
- attesa esponenziale: base 20 secondi, massimo 300 secondi;
- `info.json` ha impiegato circa 4,3 secondi nei casi misurati e può fallire su
  una singola pagina;
- una misura generata sul momento ha richiesto 26,6 secondi contro 2,3 secondi
  per una misura già pronta;
- alcuni file troncati dichiarano comunque la dimensione HTTP attesa, quindi la
  validazione deve controllare il formato;
- il preriscaldamento tramite pagina del lettore dichiarato per la Biblioteca
  Vaticana non è ancora stato verificato.

### Cortesia: due classi, un solo tetto

**Non esiste pausa fra due richieste riuscite.** È la scelta verificata nel
client HTTP di Scriptoria: i freni sono la concorrenza per host, la finestra a
raffica e il raffreddamento dopo un rifiuto. Una pausa per richiesta si
moltiplicava per ogni tassello del visore e rendeva illeggibile una pagina che
il servizio serviva in un secondo.

Tre classi, un solo tetto. `Lane::Page` è la pagina che si sta guardando,
`Lane::Thumbnail` sono le miniature del rail e le copertine, `Lane::Bulk` è uno
scaricamento. Tutte passano dallo **stesso** semaforo per host
(`host_concurrency`); chi non è la pagina prende prima un permesso di
`behind_the_page = host_concurrency - 1`, e gli scaricamenti anche uno di
`bulk_workers = workers_per_job.clamp(1, host_concurrency.max(2) - 1)`.

Ne segue l'invariante: **la pagina aperta ha sempre un posto**. Due miniature
che occupavano gli unici due posti di una biblioteca severa lasciavano la pagina
ad aspettare finché non scadeva. I permessi si prendono sempre nello stesso
ordine — `bulk_seats`, `behind_the_page`, `seats` — così due richieste non
possono tenersi a vicenda quello che serve all'altra.

La finestra a raffica e il raffreddamento valgono per tutte e tre. Le immagini
del visore (`cached_image`) però non aspettano un raffreddamento: se l'host è in
pausa (`Courtesy::cooling_down`, letto senza lucchetti asincroni) la richiesta
fallisce subito con `throttled`, e chi è già in fila usa la stessa condizione
come segnale di stop, così rinuncia e libera il posto se la pausa comincia
mentre aspetta. Gli scaricamenti e la ricerca (che scaduta l'attesa procede
comunque) non usano questa rinuncia.

Prima ancora della coda di rete, la finestra chiede l'immagine con
`local_cached_image` (deposito, memoria di lavoro, riduzione da una pagina più
grande; mai la rete), eseguito con `spawn_blocking`. Queste letture hanno una
coda loro in `cacheService` (4 posti, 2 per la pagina aperta), con richieste
uguali unite e quelle annullate scartate prima di partire. Solo se l'immagine
manca si prende un posto nella coda di rete (6 posti, 4 per la pagina aperta):
una miniatura di un libro scaricato non aspetta dietro richieste verso una
biblioteca in pausa.

Tentativi e scadenze per classe: pagina un tentativo a 90 secondi, miniatura un
tentativo a 20 secondi, scaricamento tre tentativi con la scadenza del profilo.
Una miniatura che tiene un posto per un minuto e mezzo rallenta tutto il resto e
in cambio riempie un riquadro.

I profili predefiniti si riscrivono dal registro quando cambia
`BUILTIN_PROFILES_VERSION`; i profili creati dall'utente non vengono toccati.

## Cache remota

La cache contiene materiale riproducibile: copertine, immagini remote e
risultati di ricerca. Vive nella cartella dati, non nel deposito, non entra nei
backup e può essere eliminata senza perdita.

La chiave deriva dalla richiesta canonica. Ogni valore ha un file di metadati;
una voce incompleta non viene servita. I risultati di ricerca scadono, le
immagini sono regolate dal limite complessivo. L'accesso aggiorna la data del
file, usata per eliminare prima le voci meno recenti.

### Prima quello che è sul computer

Ogni immagine di una pagina — pagina grande, miniatura del rail, copertina
dell'elenco — si chiede con **una sola forma**: `CacheRequest::Page` con numero
di pagina, misura e l'indirizzo remoto come ripiego. `size` è il lato lungo in
pixel oppure `thumb`. L'ordine è fisso:

1. il file nel deposito a quella misura (`thumb` guarda la cartella
   `thumbnails/`, che «libera spazio» non cancella);
2. la cache;
3. una copia più grande nel deposito. **Per una pagina si serve com'è**: se la
   pagina esiste sul computer a una misura migliore di quella chiesta, è quella
   che si vede, e non entra in cache (sarebbero byte di un file già sul disco,
   registrati sotto la chiave di un'altra misura). Per `thumb` la riduzione
   resta e finisce in cache — è anche il modo in cui nasce la miniatura di un
   libro scaricato prima che le miniature esistessero;
4. `remote_url`, con la cortesia del profilo della biblioteca.

**La misura scelta nelle impostazioni dice cosa chiedere alla biblioteca, non
come mostrare quello che si possiede.** Fra due copie locali vince sempre la
migliore, senza preferenze da salvare per opera: è la regola decisa il
9 settembre 2026 al posto dell'apertura preferita persistita.

**La provenienza a schermo: due parole, tre pallini.** La scritta dice solo se
il file è dell'utente («File locale») o no («File online»); il colore del
pallino dice quale dei tre rami della scala ha risposto — neutro deposito,
giallo cache, verde biblioteca. Il pallino **non** dipende più da un orologio:
l'indicatore vecchio si accendeva solo entro 30 s dall'ultima risposta, e
`lastAnswerAt` conta le risposte di *qualunque* provenienza, quindi su un libro
tutto online restava spento quasi sempre. La misura nel suggerimento è il lato
lungo dell'immagine aperta letto da OpenSeadragon, non la misura chiesta: da
quando una copia locale più grande viene servita com'è, le due divergono.

**Leggere solo i file locali** non è un ramo nuovo di questa scala: il visore
omette `remote_url` dalla richiesta, quindi il punto 4 non esiste e il motore
risponde che la pagina non è disponibile in locale. La scelta vale per il libro
aperto e non viene salvata.

L'indirizzo remoto **non** entra nella chiave di cache: dice dove andarla a
prendere, non quale immagine è. Un deposito irraggiungibile vale come «qui non
c'è niente», non come errore: la pagina si chiede alla biblioteca invece di
lasciare il visore vuoto.

**Una richiesta per volta per la stessa risorsa**, su entrambi i lati. Due
richieste identiche che si sovrappongono mancano entrambe la cache — la prima
non ha ancora finito di scriverla — e vanno entrambe a disturbare la
biblioteca. Succede di continuo: il rail rimonta una riga, si torna su una
pagina già vista, e in sviluppo React fa partire ogni effetto due volte. Chi
arriva secondo aspetta: nel motore su un turno per chiave (`one_at_a_time`),
nella finestra su una mappa delle promesse ancora aperte.

### Il visore

Il manifesto lo legge il motore in un passaggio solo (`iiif_viewer_manifest`):
portarlo alla finestra per rimandarlo indietro da leggere lo trasformava due
volte in un elenco di numeri, e su un libro di ottocento pagine era buona parte
dell'attesa all'apertura.

**Libro sul computer** → pagine lette dal deposito, senza rete. È il
comportamento di Scriptoria, che per un libro locale toglie del tutto il
riferimento al servizio della biblioteca. Per un libro scaricato a metà la
pagina mancante si chiede alla biblioteca **alla misura della cartella**, non a
una misura fissa: altrimenti finirebbe in cache sotto un nome che promette una
risoluzione che non ha.

**Ogni pagina si apre con una sola richiesta**, l'immagine intera, locale o
remota. Lo zoom a tasselli chiede una quindicina di immagini per schermata, e
ognuna attraversa il motore e occupa un posto in corsia: dove le immagini
vengono ricavate al momento — Internet Archive, Gallica — quella schermata non
arrivava mai.

La prima immagine **non aspetta `info.json`**. Se il servizio immagini include
già `sizes` nel manifesto, il parser le porta fino al visore e si usa la più
piccola misura pronta il cui lato lungo basta; se nessuna basta, la maggiore.
Quando `sizes` non è nel manifesto, si usa subito il dimezzamento calcolato
dalle dimensioni del canvas; senza dimensioni resta il tetto fisso. La stessa
scelta costruisce le miniature prive di un indirizzo esplicito. `info.json`
viene chiesto solo passando allo zoom a tasselli: aggiungerlo prima della pagina
pagherebbe fino a 4,3 secondi per scoprire una misura che spesso il
dimezzamento individua già.

**I tasselli si chiedono solo quando servono davvero**, cioè quando lo zoom
supera i pixel dell'immagine intera (`TILE_UPGRADE_FACTOR`, 1,2). Allora il
visore riapre la stessa pagina con la sorgente a tasselli, rimettendo dov'era la
posizione. Se i tasselli non arrivano, l'immagine intera resta a schermo.

**Il tetto dello zoom è nostro, non di OpenSeadragon.** Il valore predefinito
della libreria, `maxZoomPixelRatio: 1.1`, è **più basso** di
`TILE_UPGRADE_FACTOR`: la soglia dei tasselli era quindi irraggiungibile, e la
nitidezza vera non arrivava mai. Sui libri letti dal disco lo stesso tetto
lasciava uno zoom quasi inesistente, perché lì l'immagine è quella che è stata
scaricata e non c'è nessuna piramide dietro. Ora `MAX_MAGNIFICATION` vale 6:
ingrandire oltre i pixel sgrana, ma su una scansione serve, e chi legge in rete
supera intanto la soglia e riceve il dettaglio vero. Un libro locale a bassa
risoluzione resta sgranato: passare ai tasselli remoti per una pagina locale
poco definita è la scelta per pagina del Blocco 2, non una regolazione.

Un tassello perso non dichiara guasta una pagina che si vede già.

Per la miniatura di una pagina non posseduta si usa **quella dichiarata dal
manifesto**: è già pronta sul server della biblioteca, mentre ordinare una
misura piccola al servizio immagini la fa ricavare al momento e su Internet
Archive costa quanto la pagina intera.

La virtualizzazione smonta le righe fuori schermo. Copertine e miniature usano
lo stesso piccolo deposito di indirizzi locali, limitato alle 128 immagini usate
più di recente: tornando al catalogo o riaprendo un libro ricompaiono senza
decodifica e senza nuovo passaggio dal motore. Le richieste residue non più
visibili vengono tolte dalla coda, così non precedono la pagina aperta.

Le pagine grandi non restano duplicate nella memoria della finestra: tornando
su una pagina, `CacheRequest::Page` usa la stessa chiave stabile e `resolve`
legge i byte dalla cache **prima** di considerare la rete. L'indirizzo remoto
non partecipa alla chiave. Questo evita un secondo download senza trattenere in
RAM tutte le pagine visitate.

### Biblioteche che ricavano l'immagine su richiesta

`buildsImagesOnDemand` (oggi solo `archive_org`) cambia tre comportamenti del
visore, tutti misurati il 4 settembre 2026 su un libro di 308 pagine:

- **l'indice si richiede una seconda volta.** Il primo tentativo fa partire la
  costruzione e scade a 60 secondi con un errore del loro gateway; il secondo
  trova il lavoro fatto e risponde in 1,3 s. Altrove non si ritenta:
  raddoppierebbe l'attesa di un indirizzo davvero rotto.
- **la pagina si chiede in più forme, in fila** (`wholePageAttempts`: `max`, poi
  il dimezzamento, poi la larghezza nativa in numero). Il guasto è **per coppia
  pagina+misura** e deterministico: la stessa richiesta ripetuta identica
  fallisce ancora (due volte su due), mentre la stessa pagina a un'altra misura
  arriva in circa 3 secondi. Vale in tutte le direzioni — la pagina 21 fallisce
  a 1312 e arriva a piena risoluzione, la 42 fallisce a piena risoluzione e
  arriva chiedendo `2623,`. Non è la misura a essere sbagliata: è un loro
  derivato guasto, e cambiare forma lo aggira. Fuori da queste biblioteche si
  tenta una volta sola: un secondo tentativo raddoppierebbe l'attesa di un
  guasto vero senza aggirare niente. La misura del deposito non ammette
  ripieghi, o i byte finirebbero in cache sotto un nome che promette una
  risoluzione che non hanno. Le miniature restano piccole: alla misura che
  chiediamo rispondono sempre, sotto il secondo.
- **il messaggio sull'attesa lunga si mostra solo qui.** Prima compariva dopo
  otto secondi con qualunque biblioteca, spiegando un comportamento che altrove
  non esiste.

### L'indice di un libro scaricato si legge dal disco

`iiif_viewer_manifest` accetta anche `version_id` e, quando c'è insieme alla
biblioteca, prova prima il manifesto conservato nel deposito — quello che
«libera spazio» non cancella. Cercandolo solo in rete, un libro tutto sul disco
non si apriva a computer scollegato se la memoria di lavoro era stata svuotata,
pur avendo ogni pagina presente. Un deposito assente, un file mancante o un
manifesto illeggibile non sono un errore da mostrare: si prosegue dalla rete.

### Provenienza di una pagina

`resolve` sa già da dove ha preso i byte (`Source::Vault | Cache | Network`), ma
i byte tornano alla finestra grezzi: non c'è un posto dove infilare anche
questo. La cache ricorda quindi la provenienza **per chiave**, per le ultime 64
immagini (`note_source` / `source_of`), e il comando `image_source` la
restituisce. Chi ha appena ricevuto una pagina la chiede subito dopo: è una
lettura in memoria, non tocca né disco né rete, e riguarda la stessa chiave,
quindi non può raccontare la provenienza di un'altra immagine.

Il visore mostra tre stati distinti — **File locale**, **Memoria temporanea**,
**Biblioteca online** — con la misura chiesta nel suggerimento. Il verde acceso
vale solo per la biblioteca. Se il libro risultava locale e la pagina è invece
arrivata dalla rete, il visore rilegge l'inventario: qualcuno ha cancellato
quella copia mentre si leggeva, e le pagine successive non devono continuare a
essere chieste come se il libro fosse ancora tutto in casa.

### Le pagine mancanti entrano nel deposito da sole

Quando una pagina arriva dalla rete e quell'opera ha **già** una cartella per la
misura chiesta, i byte vanno nel deposito invece che nella memoria di lavoro
(`keep_in_vault`): sfogliando un libro scaricato a metà, i buchi si riempiono
senza che nessuno lanci uno scaricamento. Vale solo a colpo sicuro — pagina
intera chiesta per numero, cartella della misura già esistente, file non ancora
presente — e riusa la catena dello scaricamento (transito, validazione,
spostamento atomico, riga nell'inventario laterale con impronta e dimensioni),
ricavando anche la miniatura. Se qualcosa non riesce, la pagina si vede comunque
e finisce in cache come prima.

Il comando **Scarica questa pagina** usa `keep_viewer_page`: prende gli stessi
byte già aperti dal visore, li convalida e li promuove atomicamente nel
deposito, aggiungendo impronta e miniatura. Se un lavoro sulla stessa
digitalizzazione è attivo, il comando si ferma invece di scrivere sullo stesso
file in concorrenza.

La misura è quindi **quella con cui la pagina è arrivata**, non il tetto delle
impostazioni: il comando non fa una seconda richiesta, e su un libro non ancora
scaricato la misura mostrata nasce dal formato pronto più vicino alla larghezza
leggibile. Il suggerimento del comando la dichiara, in entrambi gli stati, così
non nasce una versione locale a una misura non scelta. La scelta esplicita della
misura per la singola pagina resta nella #459.

Il comando ha tre stati, non due: da prendere, in corso (icona che gira) e già
in casa — quest'ultimo è uno stato con il proprio colore, non un pulsante
disabilitato, perché disabilitato non distingue «non si può» da «è già fatto».
L'esito si applica alla pagina a schermo solo se è ancora quella: si confronta
digitalizzazione, indice e misura, perché la promessa può risolversi dopo un
cambio pagina. A pagina conservata il visore avvisa chi lo ospita
(`onPageKept`), e la scheda delle digitalizzazioni rilegge il deposito: non
esiste un lavoro in coda al cui termine aggiornarsi.

### Quale versione locale legge il visore

`preferredLocalSize` dice al visore quale cartella di misura preferire; se quella
misura non ha pagine si torna alla più fornita, che è il comportamento di
sempre. Il visore dichiara a sua volta la misura che sta davvero leggendo
(`onLocalSizeChange`): la scheda dell'opera segna quella riga come «in lettura»
senza indovinarla, anche quando di versioni locali ce n'è una sola. Scelta
dell'utente e versione letta restano due dati distinti — la prima scende al
visore, la seconda risale da lui.

### Il conteggio delle pagine attese

`iiif_viewer_manifest` registra `expected_asset_count` sulla digitalizzazione,
non solo lo scaricamento del libro: il manifesto è la stessa fonte in entrambi i
casi, e prima chi conservava una pagina sola dal visore lasciava in piedi il
conteggio dichiarato dalla ricerca — a volte uno — con la scheda che diceva
«1 di 1 · completa» su un manoscritto intero. La scrittura passa dal
coordinatore delle scritture e non tocca la riga quando il valore coincide. La
finestra, informata dal visore del totale del manifesto, rilegge la scheda una
volta sola per digitalizzazione.

### Rimozione di un'opera e cache dei byte

Se una traduzione è nata da una copia dell'opera (`translation_origins`), la
rimozione si ferma prima di toccare i file e l'interfaccia nomina le traduzioni
da eliminare. Lo stesso vincolo sta nello schema.

Togliere un'opera dalla biblioteca esegue `delete_source_files` (manifesto,
miniature, pagine, documento e copie ricavate di tutte le copie spariscono dal
deposito), poi `forget_version_cache` e infine `DELETE FROM sources`, con
cascata sulle righe collegate.

Quest'ultimo è **l'unico caso in cui una voce di cache se ne va prima del
tempo**: tutto il resto sono pixel di libri storici, che non cambiano. Senza di
esso lo spazio non si liberava come l'utente si aspetta, e riaggiungendo la
stessa opera le pagine tornavano dalla cache senza che la biblioteca venisse
ricontattata. La chiave è un'impronta e non si può interrogare per opera: si
guarda la richiesta registrata nel file di lato di ogni voce (`CacheMeta.request`
contiene il `version_id` per le richieste `Page`). Costa una camminata sulla
cache, che per un'azione fatta a mano una volta va benissimo. Le voci `Remote` —
manifesto, copertine chieste per indirizzo — non portano il `version_id` e
restano: escono per sfratto.

## Ottimizzazione locale

L'ottimizzazione è un lavoro CPU avviato **dalla riga della versione locale**
nella scheda della fonte: la fonte è quella riga, non una scelta dentro il
pannello — nell'intestazione della sezione non si capiva su quale versione si
stesse agendo. Legge una cartella di misura e ne **produce una nuova**
(`derived/<chiave>/<versione>/<misura>/`), senza toccare l'originale; le due
convivono, ognuna con il proprio comando per cancellare solo lei e per leggerla
nel visore. Una copia già ricavata non si ricomprime: il motore la rifiuta, e
l'interfaccia non offre il comando su quelle righe.

L'inventario del deposito è **la sola fonte di verità** per le versioni locali:
la scheda lo rilegge sempre dal motore, e non usa la fotografia che la riga di
catalogo porta dall'apertura della Biblioteca — con quella, una versione ridotta
appena creata non compariva. Un lavoro di scaricamento o ottimizzazione arrivato
a termine fa rileggere le cartelle da sé.

La stima usa gli stessi parametri e la stessa codifica del lavoro, quindi conta
solo le pagine che liberano davvero spazio. Le dimensioni originarie registrate
nel file laterale sopravvivono a passaggi successivi. Pagine non leggibili o non
riscrivibili vengono contate nel dettaglio e lasciano il lavoro in errore, senza
annullare le pagine già completate.

## Verifica del deposito

La verifica rapida controlla la presenza. Quella completa convalida il formato e
confronta le impronte disponibili. Entrambe percorrono il deposito; non usano un
inventario duplicato nel database.

Una cartella di digitalizzazione sconosciuta al database è orfana. Se l'elenco
delle versioni note è vuoto, la verifica non classifica l'intero deposito come
orfano. La cancellazione degli orfani ricalcola la situazione al momento del
comando.

## Provenienza

`provenance_events` è append-only e conserva fatti relativi a lavori, chiamate
ai modelli, approvazioni, spostamenti e rigenerazioni. Gli eventi registrano
workspace, modello, token, costo, durata, lingue, impronte ed esito quando
pertinenti.

Il testo delle revisioni di traduzione e trascrizione è immutabile; il nome di
una versione consolidata è modificabile. Approvare o ritirare
produce un evento; il puntatore sulla traduzione o sul segmento indica la
revisione corrente. Le metriche calcolate vivono in `derived_metrics` con
versione dell'algoritmo e impronte degli input.

## Backup

Il backup riguarda l'intera applicazione e contiene il database, non le immagini
del deposito. L'archivio compresso include versione, dimensione e impronta del
contenuto. Il ripristino conserva le pagine presenti, avvia una verifica del
deposito e propone solo gli scaricamenti mancanti.
L'esportazione legge le tabelle applicative da un'unica snapshot SQLite; lo
storico della ricerca federata arriva dal suo comando dedicato. Il ripristino
verifica i riferimenti fra documenti, pagine e revisioni prima di scrivere.

Le chiavi dei provider restano nel portachiavi di sistema. Il backup offre un
formato solo Glossa, dichiarato come offuscamento, e un formato cifrato con
password. Ogni backup cifrato genera un codice di recupero casuale equivalente
alla password: è mostrato una sola volta, non viene conservato da Glossa e può
aprire lo stesso archivio. I backup precedenti non sono supportati.

## Sicurezza

- la CSP della build distribuita non consente script inline o `eval`;
- le risorse remote passano dal backend e dalla cache;
- componenti di percorso provenienti da dati esterni vengono convalidati;
- le API key non vengono salvate nel database o nei backup;
- i log non contengono prompt o risposte, ma possono contenere provider,
  modelli e tempi;
- `RUST_LOG=debug` o `trace` aumenta i metadati esposti nei log di supporto.

## Verifica

- Frontend: Vitest e Testing Library.
- Backend: test Rust, inclusi servizi HTTP simulati.
- E2E: smoke test Chromium sul primo avvio e sul flusso progetto.
- CI: TypeScript/ESLint, test frontend, E2E, `cargo check`, `cargo fmt`,
  `cargo clippy -D warnings`, test Rust e audit dipendenze.


### Corpus testuale e misure multiple (base attuale)

`text_units` identifica un testo con riferimenti opzionali a opera/versione, parent e
provenienza JSON congelata. `text_unit_revisions` contiene revisioni immutabili per
ruolo (`source`, `translation`, `normalized`) e lingua, impronta e numero progressivo.
Un trigger impedisce UPDATE delle revisioni. La base non richiede una traduzione;
l’interfaccia attuale crea le unità dal percorso Memoria. Pagine/sezioni e analisi
restano nella roadmap, non vengono simulate associando indici di chunk a pagine.

`text_embeddings` usa chiave `(revision_id, provider, model, dimensions, profile)`;
ogni record richiede metadati completi e un BLOB della misura corretta. Il profilo
attuale è `source-verbatim-v1`, OpenAI small 1536 / large 3072. Il comando di rete
controlla indici, completezza, dimensioni e valori; non si scartano coppie approvate
per risposte incomplete. Cache legacy `source_phrase_embeddings` rimossa: nessun
writer o consumer attivo. Vettori utente inclusi nei backup, artefatti cache no.

`phrase_memory` punta alle revisioni correnti source/translation della stessa unità;
`phrase_memory_entries` espone i campi per UI e ricerca e deriva il workspace dal
progetto vivo. Uno spostamento non modifica le evidenze storiche; senza progetto
la coppia è senza workspace. Snapshot conserva libro/versione, traduzione/chunk,
workspace originale, impronte e selezione testuale. Offset solo quando univoco.

`vector/text_units` gestisce salvataggio, revisioni, misure e tag; `memory_search`
filtra modello/provider/dimensioni/profilo/lingue/scope prima della distanza cosine
tramite CTE MATERIALIZED. `memory_commands` contiene i wrapper Tauri. Non inserisce
coppie salvate come match a distanza zero; il frontend conserva queste nella Memoria.
`vec_add_phrase_embedding` verifica la revisione attesa, `vec_set_phrase_tags`
modifica solo tag dell’unità. `vec_update_phrase_memory(input)` confronta entrambe
le revisioni prima della scrittura atomica. La rigenerazione del workspace aggiunge
il modello selezionato e conserva tutti gli altri, con controllo dello snapshot.

Lingua delle revisioni: `language` (ISO 639-3, `und` = non indicata) più
`language_variety` (Glottocode) e `language_note`. Una lingua
corretta è una revisione nuova con lo stesso testo: `text_languages::relabel_project`
crea le revisioni per le frasi dell'opera con lingue diverse da quelle
dell'opera, ricopia le misure dell'originale, sposta i puntatori di
`phrase_memory` e registra `text.language.changed`, tutto in una transazione;
`count_relabels` le conta (una sola query con le due revisioni in join). Comandi
`vec_count_project_phrase_relabels`, `vec_relabel_project_phrases`. Elenco e
ricerca restituiscono anche `source_language_variety`/`target_language_variety`
(join sulle revisioni, la vista `phrase_memory_entries` resta invariata); la UI
le mostra con `LanguagePairLabel` («Italiano (Old Italian) → Inglese») in cima
allo Studio, nelle voci di Risorse linguistiche → Memorie e in testa a ogni
riferimento.

Tag manuali in `text_unit_tags`, non proposte automatiche né vocabolario controllato.
Fatti `text.revision.created`, `text.embedding.saved`, `text.tags.changed` nel
registro esistente con chiave distinta per ogni azione. Backup aggiunge le quattro
tabelle prima delle coppie, differisce i parent autocorrelati, ripristina con INSERT
rigoroso e include revisioni/vettori/tag. Vettori senza modello registrato non
sono supportati: nessun modello viene inferito.
Il consolidamento della beta privata richiede autorizzazione esplicita; il database precedente e i sidecar vanno conservati ad app chiusa prima della ricreazione e del ripristino applicativo.

`createProject` crea progetto, pipeline e origine di libro opzionale nella stessa
transazione. La finestra di creazione propone versioni della Biblioteca, senza
deduzioni dal file. Il collegamento non cambia né importa una trascrizione.

Costi Studio: stima e consumi usano il Popover comune; eliminati posizionamento,
portal e timer privati. Calcoli di stima e contatori del chunk invariati.
Opzioni vista su SettingRow/IconButton; importazione nella schermata vuota con
IconButton neutro.


### Protezioni Studio e accessibilità

`leaveProject` rifiuta l’uscita quando il progetto aperto è in elaborazione e
ricontrolla dopo le attese di salvataggio: nessuna pulizia dei chunk mentre
la pipeline lavora. Feedback di salvataggio/storico tradotti, eccezioni nel log.
`reportUiError` applica la stessa regola ai nuovi flussi delle risorse.
Date del catalogo e memorie normalizzate UTC con `timestampOf` già comune.
`ChoiceDots` assegna il tab stop alla scelta corrente solo se disponibile,
altrimenti alla prima abilitata. `TabButton` usa aria-disabled e blocca il click;
le linguette indisponibili sono focusabili per la spiegazione e saltate dalle frecce.

Lo Studio conserva le viste dei gruppi Memoria/Revisione/Documento in `studioGroupViews`; cambio e creazione pipeline sono bloccati durante elaborazione anche nello store. `CatalogSearchField` supporta `disabled` e motivo accessibile; il catalogo memorie disabilita la ricerca durante modifica. Le stringhe di provenienza lunghe usano `StatBlock` per andare a capo.


### Eccezione temporanea dell'audit SQLite

L’audit Cargo ignora [RUSTSEC-2026-0459](https://rustsec.org/advisories/RUSTSEC-2026-0459)
(SQLite precedente alla 3.54.0): aprendo un database insieme a un file `-wal`
preparato con dimensione di pagina diversa, le query possono restituire memoria
non inizializzata. La correzione è in `libsqlite3-sys` 0.39, non raggiungibile:
`tauri-plugin-sql` (ogni versione, anche 3.0 alpha) richiede `sqlx` 0.8, che
blocca `libsqlite3-sys` 0.30; anche `sqlx` 0.9 si ferma sotto la 0.38, e
`rusqlite` deve condividere la stessa `libsqlite3-sys`.

Esposizione: l’app apre solo il proprio `glossa.db`, scritto da lei stessa; il
backup è JSON dentro un archivio e il ripristino non apre file SQLite esterni.
Serve accesso locale alla cartella dati, che già consente di leggere il database.
L’eccezione non deve estendersi a funzioni che aprano database ricevuti da terzi.

**Rimozione (#408):** a ogni aggiornamento di `tauri-plugin-sql` o `sqlx`,
verificare se ammettono `libsqlite3-sys` ≥ 0.39; allora aggiornare `sqlx`,
`rusqlite` e il plugin insieme, togliere il `--ignore` dalla CI e rieseguire
l’audit. Tutti gli altri controlli restano attivi.

### Eccezione temporanea dell'audit zbus

L’audit Cargo ignora [RUSTSEC-2026-0724](https://rustsec.org/advisories/RUSTSEC-2026-0724)
(`zbus` precedente alla 6.9.0): un messaggio D-Bus con un campo sconosciuto può
scollegare il programma dal canale di sistema. Riguarda solo Linux.
`tauri-plugin-opener`, che apre link e file, richiede `zbus` 5 anche nell’ultima
versione (2.7.3). `zbus` 4.4 compare in `Cargo.lock` tramite `secret-service`, ma
non viene compilata.

**Rimozione (#408):** a ogni aggiornamento di `tauri-plugin-opener`, verificare se
ammette `zbus` ≥ 6.9; allora aggiornarlo e, se anche `zbus` 4.4 è uscita da
`Cargo.lock`, togliere il `--ignore` dalla CI e rieseguire l’audit.

### Identità delle copie e unione di opere

La lettura del confronto acquisisce nello stesso snapshot SQLite le due opere, le correzioni, le versioni, i documenti, le esclusioni e le appartenenze. Completa le prove con l’inventario e i manifesti presenti nel deposito. Le identità sono qualificate per biblioteca. L’ARK di Gallica si confronta anche quando è presente soltanto nel manifesto del PDF. Titolo, autore e anno concordanti o una notizia comune suggeriscono la stessa edizione. Date o volumi discordanti restano espliciti. Un identificativo della scansione concorde prevale nel giudizio di provenienza, mantenendo visibili le differenze bibliografiche. Negli altri casi Glossa indica dati insufficienti.

La base proposta privilegia la sequenza online, poi le appartenenze già registrate. La transazione immediata ricontrolla i due snapshot e i lavori attivi. Il risultato mantiene gli identificativi delle versioni e delle pagine. Le correzioni del risultato si esprimono rispetto alla base scelta. Il registro conserva gli originali, le scelte, il rimando dall’opera ritirata e la chiave di idempotenza. Un nuovo tentativo dopo il commit ritrova il risultato. I percorsi del deposito restano ancorati a biblioteca e versione. Ogni PDF dichiarato è associato alla sequenza che lo dichiara e le estrazioni mantengono il proprio PDF. La navigazione sincronizzata in Studio richiede la copia originaria o la relazione PDF–estrazione con conteggi concordanti.

Aprendo Copie, la verifica usa `declaration_origin` per trovare tutti i manifesti online senza un PDF dichiarato. Una lettura fallita lascia la verifica ripetibile e le dichiarazioni lette dalle altre copie vengono comunque registrate. Il catalogo numera le copie dello stesso tipo e mostra l’etichetta dichiarata e la provenienza disponibili.
