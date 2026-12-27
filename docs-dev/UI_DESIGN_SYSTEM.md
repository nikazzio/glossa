---
scope: ui-components
when-to-read: prima di creare o modificare componenti visivi
---
# Glossa — design system

Questo documento contiene solo contratti visivi stabili. L'implementazione delle
primitive condivise resta la sorgente di verità per API e varianti disponibili.

## Principi

- Interfaccia editoriale, calma e leggibile.
- Verde petrolio solo per selezione, focus e stato attivo.
- Rosso per azioni distruttive ed errori bloccanti.
- Ocra per cautele; giallo solo per attività in corso.
- Comandi visivi neutri, icon-only, con tooltip.
- Nessuna variante locale quando esiste una primitiva condivisa.
- Testo leggibile almeno `text-xs`; `text-caption` solo per caption uppercase.
- Focus, tastiera e ruoli ARIA fanno parte del componente.

## Palette

| Token | Valore chiaro | Uso |
|---|---:|---|
| `editorial-bg` | `#F8F5F0` | sfondo generale |
| `editorial-ink` | `#35687A` | testo principale |
| `editorial-charcoal` | `#3A7A72` | testo secondario |
| `editorial-accent` | `#2F746C` | selezione, focus, stato attivo |
| `editorial-danger` | `#A64E42` | danno ed errore bloccante |
| `editorial-muted` | `#666666` | testo secondario o disabilitato |
| `editorial-success` | `#3A7A65` | stato positivo |
| `editorial-warning` | `#7A5A14` | cautela |
| `editorial-running` | `#C49B2A` | attività in corso |
| `editorial-border` | `#C2BCB4` | bordi e separatori |
| `editorial-textbox` | `#EAE5DE` | campi e badge pieni |

Usare ruoli semantici per le superfici:

| Classe | Uso |
|---|---|
| `bg-surface-elevated` | dialog, menu, popover, header sticky |
| `bg-surface-panel` | sidebar, colonne e pannelli |
| `bg-surface-resource` | unica carta tenue per ciascuna voce delle risorse linguistiche |
| `bg-surface-hover/50` | hover su righe cliccabili |

I cataloghi di Biblioteca, Trascrizioni e Traduzioni e l’area Analisi usano
lo stesso fondo `surface-panel`. Gli alias `area-*-paper` puntano a questo
fondo comune, anche per i titoletti di gruppo fermi in cima.
Ogni catalogo mantiene il proprio inchiostro (`area-library`,
`area-transcriptions` seppia, `area-translations` indaco) solo su segni piccoli:
filetto sotto il titolo, icona dell’area e copertine mancanti.
Comandi, selezione e stati mantengono i colori semantici.
Le pagine di testo e le anteprime Markdown usano `editorial-page`, con testo
`editorial-ink`: la lettura resta distinta dai pannelli e dai campi di input.

Finestre, menu e intestazioni ferme usano `surface-elevated` pieno; pannelli
e colonne `surface-panel`. I riquadri nella panoramica workspace usano
`surface-elevated`, le righe interattive `surface-hover/50`. Le intestazioni
degli editor non sfocano né lasciano trasparire il testo sottostante.

Campi, select e textarea usano `editorial-textbox` pieno. Vietati colori
Tailwind grezzi e valori esadecimali nei componenti.

**Tema scuro.** Ogni colore è un token di `index.css` con il suo valore in
`html.dark`; la variante `dark:` segue la scelta fatta nell'app, non il
sistema. Il testo sopra un fondo pieno d'inchiostro o d'accento usa
`text-on-ink` / `text-on-accent`, mai `text-white`: nel tema scuro l'inchiostro
diventa chiaro e il bianco sopra non si legge. I colori che servono anche nel
codice (accento modificabile, sfondo per il controllo del contrasto,
evidenziazioni) hanno un test che li confronta con il foglio di stile.

**Bordi.** Tre forze: `editorial-border` pieno per i bordi strutturali, `rule`
per filetti e separatori di elenco, `rule-faint` per quelli appena accennati
(valgono con `border-`, `divide-`, `bg-`). Niente opacità scritte a mano.

**Ombre.** `shadow-modal`, `shadow-tooltip`, `shadow-warm-sm`, `shadow-warm-md`,
`shadow-page-card`, `shadow-inset-highlight(-strong)`, `shadow-chunk-current-ring`:
token con la variante scura, mai `shadow-[var(...)]`.

## Parole

Una cosa ha un nome solo, uguale in app, guida e documentazione: **chunk** (parte
di testo da tradurre), **glossario** (termini, anche quelli di DeepL),
**raccolta** (gruppo di opere), **memoria di frasi**.

## Tipografia

- `font-display`: titoli di vista e valori editoriali.
- `font-sans`: controlli, etichette e testo UI.
- `font-mono`: codice, log e metadati tecnici.
- Scala: `text-xs` 13 px, `text-sm` 15 px, `text-base` 16 px,
  `text-lg` 18 px, `text-xl` 22 px, `text-2xl` 26 px.
- Titolo di vista: `font-display italic`, responsive solo quando serve.
- Titolo sezione: uppercase, `text-caption` (11 px), `tracking-section`.
- Label statistica, intestazione di tabella: lo stile `caption-label`
  (`text-caption`, maiuscolo, `tracking-caption`, muted). Mai `text-[..px]` né
  `tracking-[..]` scritti a mano.
- Valore statistico: `font-display text-sm italic`.
- Metrica focale singola: `font-display text-lg italic`.

## Primitive obbligatorie

Le primitive vivono in `src/components/ui/`.

### IconButton

Usare per ogni comando icon-only. Include tooltip, focus e varianti canoniche.

- `tone`: `default | accent | danger | success | charcoal | muted | running`.
- `size`: `xs | sm | md | lg`.
- Toggle: `ariaPressed`.
- `disabled`: il comando resta raggiungibile con il fuoco (`aria-disabled`) e non
  agisce. Il motivo sta nel suggerimento, con `commandTitle(t, comando, motivo)`;
  mentre il comando sta lavorando basta lo `Spinner`.
- Stessa azione, stesso segno: `RefreshCw` riprova e aggiorna, `RotateCcw`
  ripristina, `Save` salva, `FileUp` importa, `CircleCheck` verificato.
- Tab: `role="tab"`, `aria-selected`, `aria-controls`; niente `ariaPressed`.
- Tab disattivato per fase/stato: resta visibile, `disabled`, e il motivo va nel tooltip (`label` include il motivo, non
  solo il nome — sennò lo screen reader perde l'identità del comando). La
  navigazione da tastiera (freccie/Home/End) salta i tab disattivati invece
  di poterli attivare.
- In righe flex può richiedere `className="shrink-0"`.
- Nessun `<button>` raw per comandi visivi dell'app. Unica eccezione: la
  **disclosure row** di un accordion, dove il target è la riga intera
  (`aria-expanded` + `aria-controls` sul `<button>`, chevron come affordance).
  Ridurre il target alla sola chevron peggiora usabilità e hit area senza
  guadagnare niente in accessibilità. Vale per la riga, non per le azioni
  dentro la riga, che restano `IconButton`.

### Hint

La spiegazione di un campo, di un comando o di un'etichetta di stato. È un
comando vero: al passaggio del mouse e al fuoco da tastiera mostra il testo, e
premendolo lo tiene aperto finché non si preme di nuovo.

- **La spiegazione la porta l'elemento che spiega.** Il titolo di sezione
  (`SectionLabel` con `hint`), l'etichetta di una riga (`SettingRow`,
  `StatRow`), il nome di un blocco: si apre passandoci sopra o premendolo. La
  «i» separata resta solo dove non c'è un'etichetta a cui attaccarla — per
  esempio accanto a un gruppo di comandi.
- Senza `children` mostra la «i» consueta; con `children` è l'elemento passato
  a portare la spiegazione (un nome che va spiegato, un'etichetta di stato).
- Sostituisce ovunque i **pulsanti finti**: un `IconButton` senza azione, che
  serviva solo a trasportare un `title`. Chi naviga da tastiera ci arrivava,
  sentiva annunciare un pulsante, premeva Invio e non succedeva niente.
- `SettingRow` e `StatRow` lo usano al posto dei loro pulsanti scritti a mano.
- Regola: **nessun comando senza azione**. Se un elemento esiste solo per
  mostrare un testo, o è `Hint`, oppure non è un comando e allora non deve
  essere raggiungibile come tale.

### Tooltip

`IconButton` integra già il tooltip. Per testo troncato, badge o elementi
non-pulsante usare `Tooltip`. Non usare il tooltip nativo `title` su elementi
interattivi.

### Menu e ClickPopover

- `Menu`: azioni contestuali o a coordinate; voci tramite `items`.
- `ClickPopover`: poche opzioni interattive ancorate a un `IconButton`.
- Il chiamante controlla `open` e `onOpenChange`.
- Il trigger usa `ariaPressed={open}` e non ribalta manualmente lo stato.
- Overlay sopra le finestre: `z-[210]`.
- `SearchPicker`: un `IconButton` che apre un elenco lungo con ricerca
  (`CatalogSearchField`) e gruppi sotto piccole didascalie maiuscole; voci
  `PopoverItem` con il codice o la seconda informazione in `description`; una
  scelta chiude. Si usa al posto di un `Select` quando le voci sono molte o
  lunghe (lingue, libri della Biblioteca): un `Select` nativo si allarga alla
  voce più lunga e allarga la finestra. Il valore scelto sta accanto, nella
  riga, troncato con il testo intero nel suggerimento; la «x» lo toglie.
- `CommandRule`: filetto verticale fra gruppi di comandi in una riga.

### PopoverItem e LinkChip

- `PopoverItem`: voce di elenco dentro un `ClickPopover` (scegliere workspace,
  raccolta, vista salvata). Si usa quando accanto alla voce vive un altro
  comando o un campo, cioè dove `Menu` non arriva.
- `MenuActionRow`: voce di comando dentro un `ClickPopover` (icona, etichetta,
  `tone` opzionale `danger`) — per menu di azioni (es. archivia/rimuovi
  raccolti in un unico trigger), non per scegliere un'opzione da un elenco
  (quello resta `PopoverItem`).
- `LinkChip`: etichetta di un legame già stabilito che, cliccata, lo scioglie.
  Il motivo sta nel `Tooltip`, mai nel `title` nativo; il nome leggibile del
  legame resta il nome del comando.
- `PopoverItem` accetta `description`, una seconda riga a spaziatura fissa
  (l'inizio di un modello di prompt salvato).
- Nessuna riga di elenco, etichetta di legame o voce di menu scritta a mano
  nei componenti.

### SectionLabel, StatRow e StatBlock

- `SectionLabel`: intestazione di sezione con icona.
- `StatRow`: label e valore corti, allineati su due colonne — non va a capo.
- `StatBlock`: label sopra, valore sotto, va a capo con `break-words` — per
  pannelli stretti con valori lunghi (titoli, descrizioni fisiche, fondi di
  conservazione); prop `href` opzionale per i link veri (pagina web, scheda
  del catalogo), che aggiunge da sé un comando di copia (`CopyButton`)
  accanto al link.
- `CopyButton`: copia negli appunti, icona che diventa un segno di spunta per
  due secondi, `size` come `IconButton`. Ogni indirizzo copiabile (manifesti,
  link a pagine esterne) lo usa — mai un pulsante di copia scritto a mano.
- Non ricreare localmente gli stessi pattern.

### TabStrip

Dentro una linguetta di colonna che raccoglie più viste (Memoria, Revisione,
Documento nello Studio di traduzione) la fila sta in `SubTabsPanel`: ferma in
cima, nome della vista aperta accanto in `font-display text-sm italic`, un solo
corpo che scorre.

Fila di linguette icona con la propria navigazione da tastiera: frecce, Home ed
End, con il focus che segue la linguetta scelta come vuole il modello ARIA.
Usarla per ogni gruppo di linguette che non sia già dentro `InspectorShell` —
sotto-schede di una finestra di impostazioni, linguette di un pannello.

- `tabs`: `{ id, label, icon }`; l'etichetta vive nel tooltip, non a schermo.
- `disabled` per linguetta: stessa regola dei tab di `InspectorShell` —
  visibile, spenta, motivo nell'etichetta, saltata da frecce e Home/End
  (sottolinguette della Revisione nello Studio di traduzione).
- `idPrefix`: da cui derivano `<prefix>-tab-<id>` e `<prefix>-panel-<id>`, così
  il pannello si collega con `aria-labelledby`.
- Il pannello attivo lo monta il chiamante, con `role="tabpanel"`.
- Non riscrivere la gestione delle frecce nei componenti: esisteva tre volte a
  mano e ogni copia divergeva su Home o sul percorso di tabulazione.

### InspectorShell

Guscio comune per una colonna a tab con collasso — nato per il pannello
Insight della traduzione, riusato identico dalla scheda opera in Biblioteca,
pensato per qualunque colonna laterale a tab futura (es. Trascrizioni): un
domani si aggiunge una tab o si cambia lo stile di collasso **in un punto
solo**.

- `tabs`/`activeTab`/`onTabChange`: barra tab a roving tabindex (`TabButton`),
  le frecce/Home/End saltano le tab disattivate.
- `actions`: contenuto a destra della barra tab (etichetta della tab attiva,
  comandi contestuali) — libero, ogni uso ci mette il suo. **L'etichetta della
  tab attiva ci va sempre**: le linguette sono icone, e senza il nome accanto
  restano leggibili solo al passaggio del mouse. È la forma già usata dal
  pannello Insight, dalla finestra delle risorse linguistiche e dalla
  configurazione della pipeline; la scheda opera in Biblioteca era l'unica
  senza.
- `panelIcon`/`panelLabel`: se presenti, mostrano sopra la barra tab
  un'intestazione con il comando di collassa/espandi (`collapsed`/
  `onCollapsedChange`) e uno slot `headerActions` per comandi accanto (es.
  chiudere il pannello). Senza `panelLabel`, niente collasso: solo tab e
  contenuto.
- Chi monta il componente resta responsabile della larghezza fisica del
  riquadro (es. un `Panel` di `react-resizable-panels` con `collapsible`):
  `collapsed` qui è solo lo specchio di quello stato, non lo decide da sé.
- `ownsPanelSemantics` (default vero): falso solo se `children` porta già un
  proprio wrapper `role="tabpanel"` per tab (più componenti di contenuto,
  ognuno con la sua identità — come i tab del documento).
- `bodyScrolls` (default vero): falso quando il contenuto porta già il proprio
  contenitore scorrevole — per esempio una barra di filtri fissa sopra un elenco
  lungo, come la colonna dei lavori nella Home. **Un solo contenitore che
  scorre per colonna**: due aree annidate dividono rotellina e tasti fra due
  destinazioni e nessuna delle due si comporta come ci si aspetta.
- `beforeTabs`: blocco fisso fra intestazione e linguette, in vista con
  qualunque scheda (l'esecuzione nello Studio di traduzione).
- Larghezza: `INSPECTOR_WIDTH` per tutti, incluso lo Studio di traduzione
  con cinque gruppi di linguette: minimo 320 px, iniziale 400 px, massimo 560 px.
- `tabRowHeightClassName`: altezza fissa della barra tab quando accanto c'è
  un'altra intestazione (la casella della Ricerca, la barra di un visore): le
  due righe hanno la stessa altezza e lo stesso filetto, e la linea sotto è una
  sola da una colonna all'altra.

### PanelSection, PageHeader, ResizeHandle

- `PanelSection`: sezione di una colonna a schede — `SectionLabel` con icona,
  filetto `rule` sotto, comandi della sezione a destra. Il corpo della scheda
  usa `PANEL_BODY_CLASSNAME` e gli elenchi etichetta–valore
  `STAT_LIST_CLASSNAME` (`ui/panelStyles.ts`); le larghezze della colonna sono
  `INSPECTOR_WIDTH` (Biblioteca e Studio uguali).
- `PageHeader`: la riga `h-14` in cima a una pagina di dettaglio — ritorno,
  segno dell'area nel suo inchiostro, identità, comandi a destra. `center`
  resta per gruppi centrati. `titleAccessory` affianca opera / pipeline: nomi troncati, menu e opzioni, tipo con icona; coppia soltanto in DeepL. Il nome della pipeline è l’unico ingresso al menu (piccola freccia muted dentro lo stesso comando, nessun pulsante separato); nel menu i comandi Rinomina/Nuova stanno in un solo gruppo sotto un solo filetto. Nessuna pillola o pannello aggiuntivo nella barra.
- `ResizeHandle`: l'unico divisore trascinabile fra colonne, con nome per chi
  legge con la voce; `layer="shell"` fra colonne dell'applicazione.

### ChoiceDots

Scelta esclusiva fra poche opzioni a cerchietti da 24 px con icona o lettera
(immagine inviata all'OCR, livello di ragionamento, modalità della pipeline, modo Struttura / Chunk aperto dell'anteprima prompt).
Un'opzione può essere `disabled` (la modalità DeepL senza chiave): resta
visibile, il motivo è nell'etichetta, le frecce la saltano; `role="radiogroup"`,
frecce/Home/End spostano scelta e fuoco, suggerimento per opzione, la scelta in
accento pieno con `text-on-accent`. L'icona di categoria accanto è muted dentro
un `Hint`, mai in ocra. Nessun cerchietto scritto a mano.

La scelta dell’immagine OCR vive in una `PanelSection` autonoma dopo il prompt,
con `SettingChoiceRow`: etichetta, opzione attiva e dimensione dell’ottimizzata
sempre leggibili. Il suggerimento della riga spiega le alternative e il ripiego.

### Barre strette

Una barra che non ci sta non taglia i comandi: sfoglio, salto a pagina e zoom
restano, i secondari passano nel menu con i tre puntini (una sola misura
decide barra e menu insieme). Una parola di stato accanto al suo segno (la
provenienza della pagina, lo stato del salvataggio) si riduce al segno, con il
testo nel suggerimento e per chi legge con la voce.

### SettingRow e campi

- Ogni impostazione usa `SettingRow` dentro una lista con `divide-y` e
  `border-y`. Subito sotto il titolo di una `PanelSection` la lista usa
  `SECTION_SETTING_LIST_CLASSNAME` (solo `border-b`): il filetto del titolo fa
  già da bordo superiore e un secondo bordo lo raddoppierebbe.
- Riga `py-2.5`, label `text-sm`, una sola icona nel comando a destra.
- L'etichetta prende lo spazio disponibile, il comando non lo ruba: `SettingRow`
  incapsula i figli in un contenitore che non si allarga. Un campo a larghezza
  piena dentro una riga riduceva «Nome» a «No…».
- Spiegazioni nel `hint`, che è un suggerimento al passaggio del mouse
  raggiungibile da tastiera, non un paragrafo permanente. Ogni valore che ha una
  conseguenza non ovvia ne ha uno.
- Input, select e textarea usano le classi campo condivise:

| Classe | Uso |
|---|---|
| `FIELD_CLASSNAME` | campo a larghezza piena, per moduli e riquadri propri |
| `FIELD_INLINE_CLASSNAME` | campo di testo accanto alla sua etichetta, che non si allarga |
| `FIELD_NUMBER_CLASSNAME` | numero breve: `w-16`, allineato a destra, monospaziato, senza le frecce native |
| `FIELD_MONO_CLASSNAME` | valori tecnici a spaziatura fissa |

- Un numero con unità di misura tiene l'unità **fuori dall'etichetta**, in una
  colonna di larghezza fissa accanto al campo: senza, i campi di due righe
  vicine finiscono a larghezze diverse e le cifre non si incolonnano.
- `Select` ha due misure di testo: `sm` (predefinita) per barre e righe
  compatte, `md` dentro le liste di impostazioni, dove un valore più piccolo
  dell'etichetta accanto si legge come una nota a margine invece che come la
  scelta fatta. La larghezza si lascia al contenuto, senza numeri fissi, salvo
  un tetto per i testi lunghi.
- Scelte esclusive con nome: `ChoiceDots` (o `SettingChoiceRow` nelle
  impostazioni) e `Select`.
- Ogni campo di ricerca usa `CatalogSearchField` (anche nei pannelli e nei
  fogli dello Studio): `onKeyDown` per Esc, `focusOnMount` quando si apre da un
  comando esplicito.
- Interruttori booleani usano `ToggleRow`.

### Dialog

- Finestre di lavoro grandi (anteprima d'importazione): `Dialog` con
  `widthClassName="max-w-6xl"`, `panelClassName="h-[90vh]"`, corpo senza
  padding a due colonne: impostazioni a sinistra (`w-96`, scorrimento proprio,
  sezioni con `SectionLabel`), contenuto a destra a tutta altezza con la sua
  barra di conteggi e la scelta di vista su `ChoiceDots`.
- Lingue di un'opera: `WorkLanguagesFields`, due sezioni (Partenza, Arrivo) di
  `SettingRow`: Lingua e Varietà con valore in `font-display`, codice mono
  piccolo, `SearchPicker` e «x»; Nota con campo in linea. Nella riga in cima
  allo Studio la coppia sta a destra, prima dei comandi dell'opera:
  `LanguagePairLabel` (nomi e varietà; le note nel suggerimento) e un
  `IconButton` lingue che apre la finestra con Annulla/Conferma, mai salvata
  all'uscita; poi `CommandRule`. Il tipo di pipeline è solo un'icona con nome e
  spiegazione nel suggerimento.
- Riferimenti della memoria: una sola riga di comandi (soglia con − cursore +
  e valore, filetto, globo, aggiorna) senza titolo ripetuto; ogni risultato:
  percentuale e cerchio, originale in `font-display` e traduzione in sans con
  il codice lingua a margine, una riga di provenienza e i dettagli in un `Hint`.
  Le coppie della Memoria del chunk (salvate, estratte, scritte a mano)
  usano la stessa forma (`PhraseLine`), con campi modificabili al posto del testo.

- Finestre modali tramite `Dialog`; conferme distruttive tramite `AlertDialog`.
- Conferma e annullamento usano i pulsanti dialog condivisi.
- Niente overlay, focus trap o gestione Escape implementati localmente.
- Comandi di conferma testuali sono ammessi solo dentro dialog.
- Una finestra a linguette (Impostazioni, configurazione della pipeline) mette
  la fila `TabStrip` nello slot `tabBar`, con il nome della linguetta aperta in
  `font-display text-sm italic` accanto. Un'azione distruttiva sull'insieme
  (azzerare le traduzioni) è un `IconButton` danger a sinistra del footer,
  sempre visibile e spento con il motivo, mai un pulsante a scritta.
- Contenuto bloccato durante un lavoro: il velo comune `PagePendingOverlay`
  (`components/common`) con la sua riga di stato; rende inerti i comandi
  coperti. Nessun velo scritto a mano. `tone="running"` lo fa oro, per il
  chunk che la pipeline sta traducendo (solo il testo, non la colonna
  delle fasi).

### Badge numerici

Conteggi compatti non interattivi: cerchio `h-5 w-5`, testo
`text-[10px] font-bold text-on-accent`, tooltip e `aria-label`. Il colore deriva
dalla mappa semantica esistente. Conteggi cliccabili usano una primitiva
interattiva.

## Pattern di layout

### Intestazione di un'area

Ogni area globale apre con il **titolo grande** in `font-display` corsivo
(`text-4xl md:text-5xl`): Traduzioni, Trascrizioni, Analisi, Biblioteca; le tre
aree con un inchiostro usano `AreaHeading`, che aggiunge il filetto. I
comandi propri dell'elenco (vista, ordinamento) stanno in fondo alla stessa
riga, allineati alla base del titolo. La Biblioteca usava una `SectionLabel`
piccola con icona: era l'unica area a non somigliare alle altre.

### Identità di un'opera

Un'opera si mostra ovunque con `WorkIdentity` (`components/common`): risultati
di ricerca, righe del catalogo, intestazione della scheda e dello Studio di
trascrizione. Ordine fisso, come una scheda di catalogo:

1. **Autore** in grassetto · anno · luogo, tipografo — `text-sm`, inchiostro.
2. **Titolo** in `font-display` corsivo, al massimo due righe (`row`), una
   riga nelle intestazioni (`header`), intero nella riga aperta (`full`); il
   testo completo sta nel suggerimento.
3. Riga piccola `text-xs` muted: biblioteca, pagine, segni di stato. È una
   riga flessibile: chi la riempie tronca il proprio testo, così barre e
   avvisi a destra restano visibili.

Luogo e tipografo sono una voce sola: se il luogo compare già nel nome del
tipografo («Lyon : F. Juste») non si ripete. Un dato di stato si scrive solo
quando dice qualcosa: il PDF si segna quando c'è, lo stato completo sta nella
riga aperta.

Nell’ispettore dell’opera, `InspectorSection` definisce le sezioni richiudibili delle schede. L’intera riga del titolo apre e chiude il contenuto, con freccia a destra, focus da tastiera e stato espanso accessibile. I comandi autonomi stanno accanto al pulsante. Le sezioni principali hanno un filetto orizzontale; quelle interne, come «Dati tecnici», usano un rientro e un filetto verticale. Chiudere mantiene montati i contenuti per preservare bozze e lavori in corso.

Nella scheda Copie digitali, «Visualizza» usa pulsanti a icona con tooltip e stato premuto per la copia in lettura. I posti delle copie assenti restano disabilitati. La pagina aperta ha comandi propri, seguiti dal PDF e dalle sequenze di immagini. La risoluzione di download sta accanto al comando di scaricamento. Subito dopo il PDF, «Immagini estratte dal PDF» raccoglie comando, conteggio e stato dell’estrazione. Ogni copia contiene i propri dati tecnici richiudibili. I collegamenti comuni all’opera chiudono il pannello. I tooltip di recupero ed eliminazione precisano quali pagine vengono toccate.

### Provenienza di un dato: parola + pallino

Quando un'informazione ha più provenienze possibili, la **parola** dice solo la
distinzione che cambia qualcosa per chi legge, e il **colore del pallino** porta
il dettaglio. Nel visore: «File locale» / «File online» come parole, pallino
neutro per il deposito, `editorial-running` (oro) per la cache,
`editorial-success` per la biblioteca appena interpellata. Il suggerimento
scrive la provenienza per esteso.

Per il pallino **non** si usa `editorial-warning`: su un cerchio da sei pixel
l'ocra profonda legge come un rosso scuro, cioè come un avviso. `warning` resta
per gli avvisi veri, che sono testo.

Un indicatore di provenienza non deve dipendere da un orologio. La versione
precedente si accendeva solo entro trenta secondi dall'ultima risposta —
contando anche le immagini lette dal disco — e su un libro tutto online restava
spento quasi sempre.

### Coppia di lingue

Una coppia di lingue si scrive sempre con `LanguagePairLabel`
(`components/languages`): «Italiano (Old Italian) → Inglese», `font-sans
text-xs`, mai corsivo. Nomi in inchiostro, varietà fra parentesi e freccia in
muted; tronca da sola e il testo intero va nel suggerimento. Accanto a un
comando lascia `mr-2` di respiro. Nelle righe di frase sta nella riga di testa,
non nel margine dei codici, così le frasi restano allineate.

### Costi

Stima e consumo usano `CostTable` (`components/pipeline`): una riga per fase con
nome, modello mono sotto, token (cache sotto) e costo, totale in fondo; per il
consumo anche le chiamate. Nessun carosello, nessuna carta. Nello Studio la riga
sotto i comandi è un solo pulsante senza suggerimento (le cifre si leggono già)
che apre un `ClickPopover` con le due tabelle: solo titoli e tabelle, né
paragrafi né suggerimenti dentro (sarebbe un secondo riquadro sopra il primo).
Il consumo non si colora: il verde resta per scelta e stato attivo.

### Grafici

I grafici stanno solo nella Home e nelle Statistiche di Analisi, dentro i loro
riquadri, e sono scritti a mano con i token dell'app (`components/dashboard/charts`):
nessuna libreria di grafici.

- **Quantità** (calendario del lavoro, barre di classifica, linea di
  andamento): una sola tinta, `editorial-ink`, dal chiaro allo scuro; il vuoto è
  `editorial-textbox`. Il calendario usa quattro toni (`/25`, `/45`, `/70`,
  pieno) a soglie sui quartili dei giorni lavorati.
- **Due serie** (traduzione e OCR nella spesa): `chart-translations` (indaco) e
  `chart-transcriptions` (seppia), versioni sature degli inchiostri d'area. Gli
  inchiostri d'area restano sui segni piccoli: come serie sono troppo spenti e si
  confondono fra loro (verificato col controllo dei colori, anche per chi
  distingue male i colori). Mai l'inchiostro d'area e la serie nello stesso
  grafico.
- **Giudizi** (`RatingBar`): due poli con il centro neutro — critico `danger`,
  scarso `danger/45`, discreto `editorial-border`, buono `success/55`, ottimo
  `success` — con legenda sotto.
- Segni sottili: barre di classifica alte 6 px, colonne larghe al massimo 24 px
  con l'estremo arrotondato e la base dritta, linea di 2 px con punto finale e
  anello del colore di fondo; due pixel di fondo fra fasce vicine, mai un bordo.
- Il testo non prende mai il colore della serie: valori e nomi nei colori del
  testo, il quadratino accanto porta l'identità. Due serie hanno sempre la
  legenda; una sola no, la dice il titolo.
- Ogni segno ha il suo valore al passaggio (suggerimento o riga di dettaglio
  sotto il calendario) e un nome per chi legge con la voce.
- Un numero di testa (`Figure`): valore `font-display text-2xl italic`,
  etichetta `caption-label` sotto, nota `text-xs` muted.
- Dati che mancano: «Dati insufficienti», mai uno zero.

### Completamento in una riga di elenco

Quanto di una cosa è già disponibile si dice con una **riga di dati a
separatori** più una **barra corta a larghezza fissa** (`w-10`, spessore 3 px)
con il conteggio accanto in `tabular-nums`: `100%` in verde a completamento
pieno, `120/328` in oro a metà, barra assente quando non c'è niente. La barra
non si stende per tutta la larghezza della riga: è un dato fra gli altri, non un
elemento grafico. I dati si troncano prima della barra, che resta visibile.

Nella riga di un elenco i dati **si concatenano** con «·» (biblioteca · pagine ·
misure · spazio): è l'opposto della regola sulle righe di dettaglio in colonna
stretta, e la differenza è la larghezza disponibile.

### Elenchi di fonti eterogenee

Quando una tendina raccoglie voci che si comportano in modo diverso, il gruppo
viene prima del segno: `Select` accetta un `group` per voce e raccoglie le voci
**consecutive** con lo stesso gruppo, senza riordinarle — l'ordine è quello di
chi costruisce l'elenco, non una sorpresa del componente.

L'intestazione del gruppo basta: niente simboli davanti ai nomi né frasi sotto
la tendina che spiegano cosa sia un gruppo. Nella scelta di dove cercare i
gruppi sono «Biblioteche» e «Raccolte», preceduti da «Tutte le biblioteche» e
dalla scelta personalizzata, e seguiti da «Solo sul sito della biblioteca»: le
biblioteche che Glossa non sa interrogare ma di cui conosce il sito. Una voce di
quest'ultimo gruppo non è una scelta: apre il sito nel browser con le parole
della casella e lascia la tendina com'era. Una fonte senza ricerca né sito
(l'indirizzo IIIF diretto) non sta nella tendina: si apre incollando
identificativo o indirizzo nella stessa casella. Nei criteri avanzati le fonti
che non cercano per parole compaiono in un gruppo a parte con il motivo al
passaggio del mouse.

### Elenchi di indirizzi

Dove un elenco raccoglie indirizzi dello stesso oggetto (i dati tecnici di una
copia digitale), ogni voce si riconosce dal **segno**, non da un'etichetta: sei
righe di parole accanto a sei indirizzi sono una colonna che nessuno rilegge.
Il nome per esteso sta nel tooltip del segno. L'indirizzo si tronca e si legge
intero al passaggio del mouse, con accanto copia e apertura nel browser.

Nelle righe dati dei blocchi tecnici il nome del campo è in **grassetto normale**,
non in maiuscoletto spaziato: il maiuscolo su elenchi lunghi si legge peggio e
rallenta. Vale per i dati che arrivano da fuori (le voci di un manifesto), dove
i nomi li sceglie la biblioteca e possono essere lunghi.

### Catalogo: un solo modello

Biblioteca e Trascrizioni sono lo stesso catalogo, e le Traduzioni lo
seguiranno: titolo grande con `CatalogViewSwitch` (elenco, copertine, tabella)
e i comandi d'insieme in fondo alla riga, `CatalogSearchField` e filtri rapidi
sotto, elenco con `CATALOG_LIST_CLASSNAME`/`CATALOG_GRID_CLASSNAME`, gruppi
con `CATALOG_GROUP_HEADER_CLASSNAME`, colonna di `ShelfItem` a destra. I
comandi di riga sono sempre `CommandBar`: icone neutre con la descrizione al
passaggio, in gruppi divisi da un filetto, `inline` nella riga a elenco,
`menu` nelle copertine e nella tabella. L'avanzamento è `CompletionBar`. Le
classi condivise stanno in `ui/catalogStyles.ts`. Un catalogo nuovo copia la
Biblioteca pezzo per pezzo: nessuna riga, scaffale o barra di comandi scritta
a mano.

In Biblioteca il menu «Altri comandi» sta in alto a destra sulla copertina. «Dettagli» (`LibraryCatalogDetails`) si apre a destra: dati dell’opera, lavoro collegato, copie in una riga ciascuna; risoluzioni e indirizzi stanno solo nella scheda dell’opera. Fra le copertine (`LibraryCatalogGrid`) la scheda prende due posti e il riquadro scorre dentro la sua altezza, così la fila resta uguale; sotto i 33rem, con una colonna sola, il riquadro va sotto. Sul bordo destro il riquadro si apre a sinistra: la scheda resta dov’era e quella accanto passa alla riga dopo, spingendo le successive (`placeExpandable`). La scheda si scopre dal lato fermo e le altre scivolano al posto nuovo in `MOTION_DURATION_MOVE` (0,35 s), così si vede dove vanno. In elenco occupa la metà destra della riga e si apre in altezza. Chiuso, il riquadro non resta nel DOM. Le tre griglie usano `CATALOG_GRID_FRAME_CLASSNAME`, `CATALOG_GRID_CLASSNAME` e `CATALOG_CARD_CLASSNAME`. Le schede del pannello destro entrano con una breve dissolvenza, che rispetta la preferenza di movimento ridotto.

Nelle Trascrizioni la riga apre con il **nome** della trascrizione in
`font-display` corsivo `text-lg`, e sotto l'opera in forma compatta
(`WorkIdentity` `header`: autore · anno · luogo, tipografo, titolo su una
riga). Se il nome è il titolo dell'opera non si ripete, e la riga torna quella
della Biblioteca (`WorkIdentity` `row`). Il nome si cambia nel posto in cui
sta: il campo sostituisce la riga del nome, Invio salva, Esc o uscire
annullano.

### Scaffali e filtri rapidi

Un catalogo si organizza con una **colonna di scaffali** a destra (larghezza
fissa `w-56`, voci con segno, nome e conteggio in `tabular-nums`, la scelta in
verde tenue) e, sopra l'elenco, la ricerca in una riga sua con sotto i **filtri
rapidi**: una `Select` per aspetto, con
il conteggio accanto a ogni valore e il bordo verde quando il filtro è attivo.
Nessun pannello filtri a destra: stringendo la finestra si chiudeva da solo e
non si riapriva. Una sola cosa è scelta nella colonna — uno scaffale o una
raccolta —; i filtri rapidi la restringono e «azzera» toglie solo quelli.

Le voci nuove di una sezione (raccolte, viste salvate) si creano dal «+»
`IconButton` accanto al titoletto: il campo per il nome compare dove comparirà
la voce, con il fuoco, e si chiude con Invio (salva), Esc o uscendo (annulla).
Un campo che compare da solo quando cambia qualcos'altro disorienta. Se il «+»
non si può usare resta visibile, disattivato, e il suggerimento dice perché;
una sezione vuota lo dice con una riga `text-xs` muted.

### Scelta multipla e comandi al passaggio

In un catalogo lungo i comandi di riga non restano accesi: compaiono con
`group-hover` e `group-focus-within` sulla riga (opacità, non `display`, così
il tabulatore li raggiunge e il fuoco li mostra). Restano visibili le
informazioni — collegamenti, stato — e l'avanzamento di un lavoro in corso.
Nella riga a elenco i collegamenti (workspace, raccolte) stanno in basso a
sinistra; gli altri comandi in alto a destra, allineati alla prima riga, come
`IconButton` in fila divisi in gruppi da un filetto verticale (`h-4 w-px
bg-editorial-border`): creazione | lavori sulle immagini | conservazione.
Eliminare resta neutro: la conferma arriva dopo. Dove lo spazio è poco
(copertine, tabella) gli stessi comandi stanno in un menu.

Le copertine di una griglia hanno tutte la stessa misura (`auto-rows-fr`, scheda
`h-full`): a stringersi è il titolo. Dei collegamenti se ne mostrano due, gli
altri diventano «+N» con i nomi nel suggerimento: tagliarli con `overflow-hidden`
lasciava comandi invisibili raggiungibili col tabulatore.
La scelta multipla segue i gestori di file: click apre, Ctrl/⌘ aggiunge o
toglie, Maiuscolo sceglie l'intervallo; il segno di spunta a sinistra resta
visibile su tutte le righe finché la scelta non è vuota. I comandi sulla scelta
stanno in una barra `role="toolbar"` sopra l'elenco, con fondo verde tenue e il
conteggio: sono comandi per l'insieme, quindi non sulla riga.

### Tabella di catalogo

Accanto a righe e copertine, un catalogo può offrire la tabella: `table`
semantica, intestazione comune `CatalogTableHead`, ferma in cima, con le colonne ordinabili
come pulsanti, `aria-sort`, freccia e scelta in verde; un secondo clic inverte
l’ordine e chi non ha il dato resta in fondo. Il titolo resta in
`font-display` corsivo su due righe al massimo, l'autore in grassetto, i dati
secondari in `text-xs` muted. Selezione, trascinamento e comandi al passaggio
sono gli stessi della riga. Il raggruppamento divide l'elenco in sezioni con
intestazione `sticky` in `font-display` e il conteggio accanto.

### Barre filtro

- Label attiva in `font-display italic`.
- Opzioni icon-only con tooltip.
- Selezione tramite `tone="accent"`.
- Ordine e posizione restano stabili tra viste equivalenti.

### Movimento

Tutti i movimenti nascono dai token in `components/layout/motion.ts`
(`EASE_EDITORIAL`, `MOTION_DURATION`, `MOTION_SHIFT`, `LIST_STAGGER`): durate
brevi (0,18 s), spostamenti di pochi pixel, nessun rimbalzo. Sono schermate di
lavoro attraversate decine di volte al giorno: un movimento lungo diventa
un'attesa, e la seconda volta è già di troppo.

- Cambio area: il contenuto entra con dissolvenza e `MOTION_SHIFT` di scivolo,
  senza uscita animata — tenere montate due aree insieme costerebbe letture
  doppie.
- Elenchi: `ListReveal` sfalsa le righe di `LIST_STAGGER`, e il ritardo smette
  di crescere dopo `LIST_STAGGER_MAX`. La cascata vale solo alla prima
  comparsa (`stagger={false}` dopo): le righe che entrano per un filtro
  compaiono insieme, senza farsi riaspettare.
- Elenco e scheda di un'opera: la nuova vista entra con dissolvenza e
  `MOTION_SHIFT`, senza aspettare l'uscita della precedente — un'uscita
  animata prima dell'ingresso rendeva ogni apertura più lenta.
- Parole cercate nei risultati: `ui/Highlighted`, `font-semibold` nel colore
  d'accento, dove compaiono (riga e scheda aperta); nessuna riga di spiegazione.
  Un risultato senza parole nella scheda porta un'icona muted con `Hint`.
- Risultati che arrivano dopo i primi (pagina successiva, biblioteca più
  lenta): dissolvenza con `MOTION_SHIFT`; quelli già visti non si rianimano
  quando ritornano sullo schermo scorrendo. Il comando che li ha chiesti resta al
  suo posto e mostra lo `Spinner` finché non sono arrivati.
- Righe che si aprono (risultati di ricerca): altezza animata con
  `MOTION_DURATION` ed `EASE_EDITORIAL`, gli stessi di ogni riquadro.
- Riquadri richiudibili: altezza animata con `AnimatePresence`; chiuso, il
  contenuto **non resta** nel DOM, altrimenti lo raggiungerebbe il tabulatore.
- `MotionConfig reducedMotion="user"` sta alla radice dell'applicazione: nessun
  componente deve ricordarsi di rispettare la preferenza di sistema, ma chi
  anima l'altezza aggiunge comunque il proprio controllo, perché lì la
  preferenza cambia il fotogramma iniziale e non solo la durata.

### Riordino a trascinamento

Dove l'ordine è una preferenza dell'utente (i riquadri della Home e delle Statistiche), si
trascina da una **maniglia** dedicata e non dall'intera intestazione: l'header
porta già comandi, e un'intera superficie trascinabile trasforma ogni click
mancato in uno spostamento. La maniglia arriva al riquadro tramite contesto
(`sectionDragHandle`), così la sezione non sa niente del trascinamento. Ordine e
colonna vivono in `uiStore` e sopravvivono alla chiusura.

### Shell e pannelli

- Sidebar e rail usano larghezze persistite nello store UI.
- Consumer non duplicano larghezze hard-coded.
- Grip sempre visibile; stato hover, drag e focus riconoscibile.
- Animazioni usano i token di motion condivisi.
- Fly-out non coprono il controllo che li ha aperti e si chiudono con Escape.
- Barra di sinistra (`WorkspaceRailNext`): solo navigazione (Home e Ricerca
  come voci singole in cima, aree nell'ordine del lavoro con le viste di
  Analisi sotto la sua voce, workspace), gruppi aperti da un
  filetto (`ShellNavSection`), una riga per voce con la spiegazione nel
  suggerimento. Voce scelta: velatura `bg-editorial-accent/6`, nome e
  cerchietto in accento, nessuna barretta. Due misure di cerchietto, uguali aperta e chiusa: voci
  principali `h-7` icona 14, viste di Analisi `h-5` icona 11. In fondo il
  menu generale (`ShellNavFooter`): salva, risorse linguistiche, impostazioni,
  guida, lingua; in fila da aperta, in colonna da chiusa. Chiusa: restano le
  icone, niente titoli di gruppo; una voce porta alla pagina senza riaprire.
- Collasso: entrambi i pannelli hanno `PANEL_FLEX_TRANSITION_CLASS`; il
  contenuto della barra ha subito la larghezza finale (64 px chiusa, minimo
  198 aperta, cioè la larghezza esatta del menu generale, che è anche quella
  iniziale; massimo 420) e il pannello `overflow-hidden` lo scopre senza ricomporlo.

### Impostazioni

- Radice: `space-y-10`, `role="tabpanel"`, `aria-labelledby`.
- Sezione: `PanelSection` (titolo con il filetto sotto, comandi della sezione
  nello slot `actions`), come nella scheda dell'opera della Biblioteca. Sotto,
  l'elenco usa `SECTION_SETTING_LIST_CLASSNAME`: il filetto del titolo fa da
  bordo superiore, quindi un filetto fra le righe e uno solo in fondo. Mai due
  elenchi a filetti attaccati: righe della stessa sezione stanno in un elenco
  solo; un `ToggleRow` dentro un elenco va in un contenitore `py-2.5`.
- Elenchi: righe piatte separate, niente card o pill. Una riga isolata senza
  titolo sopra ha filetto sopra e sotto.
- Una scheda che raccoglie argomenti diversi si divide in **sotto-linguette**
  con `SettingsSubTabs` invece di diventare un rotolo unico: fila `TabStrip`,
  accanto l'etichetta della linguetta attiva in `font-display italic`.
- Ogni impostazione è una riga (`SettingRow`) dentro una lista a filetti:
  niente caselle affiancate, riquadri cliccabili o paragrafi fissi (la
  spiegazione va nel `hint` della riga o del `SectionLabel`).
- Scelta esclusiva: `SettingChoiceRow` (cerchietti `ChoiceDots` con il nome
  della scelta accanto) quando le opzioni hanno un'icona naturale, `Select`
  `md` quando sono solo parole.
- Una cartella è una `FolderRow`, riga di un elenco: nome, percorso mono sotto,
  icona cartella a destra per sceglierne un'altra.
- Sotto-linguette (`SettingsSubTabs`) senza filetto proprio: la separazione la
  dà il titolo della prima sezione.
- Salvataggio al cambio, salvo input intermedi che richiedono conferma
  esplicita. In quel caso mostrare stato non salvato e comando di ripristino.
- Ordine generale: modalità, coppia DeepL sempre visibile (disabilitata fuori DeepL), Descrizione comune del lavoro.

### Elenchi di versioni e comandi per riga

Le anteprime dei prompt della pipeline, nelle opzioni e nel chunk, usano
la stessa superficie `surface-resource` delle risorse linguistiche e il
contrasto `linguistic-resource`: un fondo per messaggio/blocco, testo aperto
senza fondo annidato. Accento verde sul bordo sinistro richiesto esplicitamente dall’utente. Gli editor aprono una bozza con conferma/annullamento a icona; rifinitura e applicazione modelli non salvano prima della conferma. I prompt di sistema nell’anteprima (`SystemTextCard`): carta come gli altri pezzi con lucchetto `IconButton` (aperto in tono accent, `ariaPressed`); aperto diventa `PipelinePromptEditor` con il lucchetto fra i comandi; interruttore di un pezzo facoltativo `ToggleRight`/`ToggleLeft` con `ariaPressed` nel gruppo comandi, anche sulla riga grigia del pezzo spento; i pezzi con contenuto altrove hanno solo `ArrowUpRight` che apre la scheda, senza lucchetto. Testo dei prompt sempre `font-mono`, in lettura e in modifica. L’anteprima delle opzioni è una vista sola: per fase, due gruppi `SectionLabel` (messaggio di sistema / utente) e una carta per pezzo, a destra tre gruppi divisi dal filetto verticale (`CommandRule`, `h-4 w-px bg-editorial-border`): informazioni come icone muted con `Hint` (tipo del pezzo: `Settings2` di sistema, `Braces` automatico; provenienza `PromptSourceIcon`: `BookMarked` template, `PenLine` personalizzato, niente se predefinito) | comandi (apertura della scheda `ArrowUpRight`, lucchetto) | occhio e copia; nessuna scritta lunga, nessun badge; i pezzi assenti sono una riga muted con filetto sinistro neutro, titolo in corsivo con `Hint` e motivo. Ogni testo si espande e si copia integralmente. Le fasi non usate restano visibili ma disabilitate; audit/coerenza restano disponibili in DeepL.
Gli editor prompt/descrizione usano `FIELD_MONO_CLASSNAME` nella bozza; un solo fondo tenue per la carta.

Le Risorse linguistiche usano `TabStrip` nella fila della finestra e ricerca
`CatalogSearchField`. Ogni voce ha un unico fondo `surface-resource`, carta
calda appena distinta dalla finestra, separata dalle altre voci con spazio.
Anteprima e dettagli aperti ereditano questo fondo: niente superfici annidate,
bianco acceso o separatori fra i campi di un modulo. I campi modificabili
conservano il proprio fondo `editorial-textbox`. La classe `linguistic-resource`
usa `resource-muted` per etichette e metadati: contrasto sulla carta 5,01:1
in chiaro e 6,13:1 in scuro; testo principale 5,37:1 e 11,10:1. Rinomina del glossario al posto del
nome, nello stesso flex della testata, senza aggiungere un campo a tutta riga. Titoli editoriali distinguono
le voci, testo e spaziatura distinguono le informazioni al loro interno.
La variante `compact` di `Dialog` riduce testata e footer delle risorse e
finestre collegate, conservando focus, tastiera e semantica della primitiva.
Copia usa `PopoverItem` con proprietario come seconda riga e scelta segnata;
importazione usa `IconButton`, spiegazioni nei `Hint`, anteprima su carta leggera;
esportazione offre CSV/Excel affiancati. Nessun selettore o comando raw locale.
Riferimento per raggruppamento e superfici: [NN/g, Common Region](https://www.nngroup.com/articles/common-region/).

Glossari: icona condivisione o scudo per originale condiviso/correzioni locali,
ambito nel `Hint`; il più vicino allo scudo spiega che le nuove voci sono
condivise. Le coppie si leggono come testo affiancato; solo la voce in modifica
mostra i campi comuni. Note a richiesta. Il più inserisce in cima e porta il
fuoco al termine; spunta = termina modifica della voce, dischetto = salva il
glossario. Più e dischetto stanno nella stessa intestazione sticky delle voci.

Modelli di prompt: titolo, icone per ambito/flusso/modello, anteprima breve e
comando per leggere tutto. Il testo condivide la carta della voce, senza
riquadro interno: fondo sul contenitore, clamp sull'anteprima interna. Modifica
nella propria voce, creazione in cima.
Il modulo usa una griglia responsive a due colonne con `FieldLabel` e campi
comuni, senza `SettingRow` o filetti ripetuti: è un modulo, non un elenco di
impostazioni. Nome e testo hanno tutta la larghezza; ambito/flusso e
servizio/modello sono affiancati. I motivi e le spiegazioni restano nei `Hint`.

Memorie: origine e lingue in una testata compatta, coppia affiancata, tag come
riassunto breve. Il comando dei dettagli apre una sola voce per volta. Anche
aperti, i dettagli sono compatti: provenienza a due colonne con `ResourceFact`
(icona esplicativa e valore che va a capo), misure e tag affiancati, senza
filetti interni. Numero delle misure visibile; ogni modello disponibile ha una riga propria,
con dimensione e relativo `Hint`. Durante il calcolo il comando usa `Loader2`
animato, accompagnato da uno stato accessibile.
La provenienza estesa nei Riferimenti dello Studio conserva `StatBlock` per
nomi e titoli lunghi. Ricerca realmente disabilitata con motivo durante le
modifiche; non ignorare silenziosamente la digitazione.

Quando una riga descrive una cosa su cui si può agire — una versione locale di
un libro, un profilo, un file — i comandi che la riguardano stanno **su quella
riga**, non nell'intestazione della sezione: nell'intestazione non si capisce su
quale delle righe agiscano. Restano nell'intestazione soltanto i comandi che
valgono per l'insieme, e il loro testo dice che valgono per tutto.

I dati della riga stanno su righe separate (`StatRow` dentro un `dl`), non
concatenati con punti su una riga sola: in una colonna stretta quattro dati
separati da «·» non si leggono.

### Pannelli modello + prompt

Ogni pannello che configura una chiamata a un modello (fase di traduzione,
giudizio, scheda OCR della trascrizione) ha la stessa forma: una `PanelSection`
con il **Modello** (fornitore + modello + lucchetto su una riga, comandi di
taratura sotto, opzioni del fornitore come righe con interruttore) e una sezione
**Prompt** (carta tenue e bordo verde; espandi e modifica fuori dalla bozza, conferma/annulla nella bozza). Nella configurazione della pipeline la sezione
Modello è una sola, `ModelSection`, per fasi e giudizio; altrove (OCR, memoria, «Migliora prompt») è `ModelChoice`. Entrambe usano `ModelTuningRow` per ragionamento e temperatura e `UnavailableModelNote`, la riga di avviso sotto un modello non più disponibile. Nessun testo di
spiegazione fisso: il perché sta nei suggerimenti dei titoli, delle righe e dei
comandi, e un comando spento dice il motivo («Modifica prompt — esistono già
traduzioni», «Rifinisci… — manca la chiave di X»). Le icone di categoria della
taratura (ragionamento, temperatura) sono muted dentro un `Hint`, mai in ocra.
La pipeline usa `PipelinePromptEditor`; la lettura automatica usa `PromptPanel` (vedi «Pannello del prompt»). La spiegazione la porta il titolo della carta (`Hint` con `children`, come `SectionLabel`), nessuna «i» separata; vista di lettura fino a 12 righe. Accanto al titolo `PromptSourceLabel`: Predefinito / Personalizzato / Template «nome», riconosciuto confrontando il testo (`describePromptSource`); niente pillola «Personalizzato». Campi di modifica dei prompt alti 16 righe. Un suggerimento Radix non intercetta mai il puntatore (regola CSS sul contenitore) e quello sul nome della pipeline resta chiuso a menu aperto. I modelli salvati stanno in
due `ClickPopover` (`PromptTemplateMenus`), il libro con `CatalogSearchField` e
`PopoverItem`, il segnalibro con `RenameField`; niente eliminazione lì, si
elimina nelle risorse linguistiche. La conferma applica testo ed eventuali impostazioni del modello insieme; annullare scarta entrambi.
Le scelte di taratura sotto il modello (livello di ragionamento, immagine
inviata dall'OCR) sono cerchietti da 24 px con icona e suggerimento, preceduti
da un'icona di categoria. Il comando principale di un pannello che si chiude
(leggi la pagina) resta anche nel pannello chiuso, sotto il comando di
riapertura.

### Barra di stato

Tre zone stabili: contesto a sinistra, stato centrale, comandi globali a
destra. Un'informazione non cambia posizione passando tra sezioni.

Lo stato del salvataggio di uno Studio (traduzione o trascrizione) vive qui,
in fondo a destra: pallino e parola, suggerimento con l'ora dell'ultimo
salvataggio e un messaggio tradotto in caso di errore; dettagli tecnici nel log. Nella testata del foglio resta solo il
dischetto, spento senza niente da salvare (motivo nel suggerimento se è
bloccato), `danger` con «Riprova» dopo un errore. La barra è una regione
`aria-live`: si annuncia solo l'errore, mai «da salvare» o «salvato».

### Verifica di un testo

Verificato = `CircleCheck` in un `IconButton` accanto al titolo del foglio,
`success` quando acceso, `ariaPressed`; mai un lucchetto. Il lucchetto non
serve a dire «non modificabile»: lo dice il comando che rende modificabile
(matita accesa o spenta). Uno stato di cautela («da aggiornare») si affianca
alla spunta, non la sostituisce, ed è ocra, non oro (oro = lavoro in corso).

### Comandi nel margine della pagina

Due pagine affiancate (originale e traduzione) devono restare in linea: una
testata non cresce per ospitare comandi in più. I comandi di vista di una
pagina (fasi, confronto) stanno in colonna nel margine destro della pagina,
`IconButton` xs con suggerimento a sinistra, fermi mentre il testo scorre; il
margine è uguale sulle due pagine anche dove la colonna non c'è.

### Editor della pagina

`components/editor/PageEditor` è l'editor dei testi lunghi (oggi pagina di
trascrizione e testo delle note). Textarea nativa sopra uno strato con gli
stessi caratteri, dove i passaggi annotati sono `mark.hl-annot`: un solo colore
per tutte le note, il tipo sta nel suggerimento e nella scheda della nota.

- Due modalità, **Scrivi** e **Leggi** (Markdown reso, passaggi evidenziati);
  niente vista affiancata, accanto c'è già l'immagine.
- Comandi in colonna nel margine destro (`IconButton` xs, suggerimento a
  sinistra): modalità, nota sul testo selezionato (Ctrl/⌘+Alt+N), un
  `ClickPopover` con formattazione e dimensione del testo, copia. La barra sopra
  il foglio resta per titolo, verifica e salvataggio.
- Le modifiche dei comandi passano come digitazione (`insertText`), così
  l'annulla del sistema resta valido.
- Variante `compact` senza margine e senza Leggi, per il testo di una nota.

### Pannello del prompt

`components/prompt/PromptPanel` è il pannello di un prompt (oggi lettura
automatica: scheda OCR dello Studio e impostazioni OCR del workspace). Niente
carta propria: titoletto `SectionLabel` con filetto, provenienza accanto in
`text-xs`, testo in lettura (sei righe, «leggi tutto»), in modifica una sola
textarea `FIELD_MONO`. Comandi in modifica: rifinisci, template, ripristina,
salva (spunta, Ctrl+Invio), scarta (X, Esc); tooltip espliciti su cosa salvano.
La bozza può stare in chi monta il pannello (`draft`/`onDraftChange`) per
sopravvivere a un cambio di scheda. `PromptTemplateLibrary`: ricerca, usa,
aggiorna con il testo attuale, elimina con conferma in riga, salva come nuovo.
L'editor dei prompt della traduzione (`PipelinePromptEditor` con
`PromptTemplateMenus`) passa a questo pannello nel riordino della traduzione.

### Note della trascrizione

Scheda Note della colonna Strumenti: filtro per tipo con `ChoiceDots` (un
pallino per tipo, conteggio nel nome), gruppi `PanelSection` Pagina / Nel testo /
Da riagganciare (quest'ultimo attenuato), una riga per nota con icona e nome
del tipo in `text-caption` maiuscolo, passaggio in corsivo, testo; comandi al
passaggio (trova, aggancia, modifica, elimina con conferma in riga). Colore del
tipo neutro (`charcoal`), il Dubbio in `warning`.

Il comando di lettura della pagina sta sopra le schede (`beforeTabs`), grande
(`h-14 w-14`) come l'avvio dello Studio di traduzione, con servizio, modello e
costo dell'ultima lettura accanto.

## Accessibilità

- Focus visibile: `focus-visible:ring-2 focus-visible:ring-editorial-accent`.
- Disabilitato: `disabled:opacity-40 disabled:cursor-not-allowed`.
- Tablist con roving tabindex; frecce, Home ed End spostano il focus.
- Enter, Space o click attivano la voce.
- Tabpanel collegato con `aria-labelledby`.
- Testo e stati non dipendono dal solo colore.
- Animazioni rispettano `prefers-reduced-motion`.

## Console e pannello lavori

Console usa solo token `terminal-*`; pannello lavori usa token editoriali.
Niente colori neon o valori locali.

| Token console | Chiaro | Scuro | Uso |
|---|---:|---:|---|
| `terminal-bg` | `#F7F3EC` | `#0D0B09` | sfondo |
| `terminal-chrome` | `#EFE8DC` | `#131008` | header |
| `terminal-border` | `#C6BEB0` | `#2A2218` | separatori |
| `terminal-ink` | `#2F2A23` | `#D8CFC5` | testo |
| `terminal-secondary` | `#665748` | `#8A7A6E` | metadati |
| `terminal-error` | `#862E1E` | `#C07060` | errori |
| `terminal-warn` | `#6F5410` | `#C49B2A` | avvisi |
| `terminal-success` | `#275B4A` | `#5A9A7A` | esiti positivi |
| `terminal-info` | `#315B72` | `#7898AA` | informazioni |

- Aree scroll console: `.terminal-scrollbar`.
- Header: riga chrome con titolo, stato e chiusura; toolbar separata.
- Drawer ridimensionabile tra 160 e 520 px, altezza persistita.
- Testata e toolbar sono primitive condivise (`components/console/ConsoleChrome`
  e `ConsoleToolbar`): titolo, conteggio righe visibili, stato, chiusura; sotto,
  ricerca sempre visibile, gruppi di filtri richiudibili e comandi a destra.
  Ogni console nuova le riusa — due console con filtri disposti diversamente
  sono due console che si imparano due volte.
- Filtro spento = testo barrato in `terminal-dim`, non colore assente: lo stato
  si legge senza distinguere le tinte.
- Il pannello in basso ha tre schede — messaggi della pipeline (solo dentro una
  traduzione), log di sistema e lavori. Aperto dalla barra di stato parte sempre
  dal log di sistema; l'indicatore dei lavori apre i lavori. Fuori da una
  traduzione ripiega sul log di sistema, mai su una scheda vuota.
- Il log di sistema scorre da solo e colora i dati JSON come un editor, con i
  token esistenti: chiavi `terminal-info`, testi `terminal-success`, numeri
  `terminal-accent`, `true`/`false`/`null` `terminal-error`, punteggiatura
  `terminal-secondary`. Il comando `{}` nella toolbar spegne i colori.

## Controllo prima di aggiungere UI

1. Cercare un caso equivalente.
2. Riutilizzare la primitiva esistente.
3. Verificare tema chiaro/scuro, focus, tastiera, tooltip e testo lungo.
4. Aggiungere una variante solo quando il comportamento non è esprimibile con
   quelle esistenti.

Il riferimento visivo live è nella guida di stile interna dell'app.


Risorse Memorie: elenco piatto, dettagli compatti con ResourceFact, Select e
IconButton neutri. Bozze protette durante cambio scheda,
filtri e chiusura. Le correzioni ai testi riguardano la memoria: evidenza iniziale
congelata e riga esplicita dopo modifica dell’originale. Costi su Popover comune,
nessun pannello con portal/posizionamento/timer propri. Opzioni vista su righe
comuni; importazione a vuoto con IconButton. Tab indisponibili aria-disabled,
focusabili per il motivo e mai attivabili. Dettagli tecnici di errore nel log.

Le ricerche non disponibili durante modifica sono disabilitate con motivo accessibile. Nelle provenienze, nomi e titoli lunghi vanno a capo con `StatBlock`, senza invadere la colonna.

### Confronto tra opere nella Biblioteca

La griglia limita la larghezza della scheda e usa una fascia verticale per la copertina intera. Anno e autore precedono il titolo editoriale. L’elenco separa identità bibliografica, conteggi per copia e comandi. I dettagli delle misure si aprono da tastiera. La tabella usa intestazioni ferme, freccia direzionale e stato accessibile, con disponibilità e fase in colonne distinte.

Il confronto si apre dalla barra di selezione in un dialog ampio. Allinea i campi delle due opere, distingue coincidenze, assenze e differenze con parole e dichiara origine e motivo delle scelte. Le sezioni dei fatti, dei lavori e del risultato si possono richiudere. La conferma riporta sempre la scheda risultante.
