# Design

## Context

- `src/models/catalog.ts` è l'unica fonte per prezzi, contesto, visione e
  ragionamento. È una costante; le sue funzioni sono sincrone e molto usate.
- Precedente da riusare: elenco delle lingue (`languages.rs`,
  `languageListService.ts`): Rust scarica, TypeScript valida e unisce, Rust
  salva con file temporaneo.
- Le chiavi API si leggono solo in Rust.

## Decisions

### D1 — Fonti e unione

Un modello OpenAI è selezionabile se compare nell'elenco di OpenAI e models.dev
lo descrive come modello di testo generale. Esclusi: `type` valorizzato, uscita
diversa dal solo testo, `*-healthcare`, `*-codex`, `gpt-daybreak-*`,
`*-deep-research*`, gli alias con data quando esiste l'id senza data e l'alias
`gpt-5.6` (uguale a `gpt-5.6-sol`). Un id presente solo in OpenAI non è
classificabile: resta fuori e il risultato della sincronizzazione dice quanti
sono. La data di chiusura viene solo da OpenAI.

### D2 — Trasporto

`models_fetch_sources("openai")` legge la chiave, chiama `GET /v1/models` e
`https://models.dev/api.json` in parallelo e restituisce al frontend solo la
sezione OpenAI. La chiave va solo a OpenAI, nell'intestazione. Il risultato si
salva in `<dati>/models/openai.json`. Se una delle due fonti fallisce, non si
salva nulla.

### D3 — Catalogo in memoria

L'elenco incluso resta come partenza, nello stesso formato. All'avvio, prima
del primo disegno, l'elenco salvato sostituisce quello incluso del provider. Uno
store Zustand tiene le voci; le funzioni del catalogo leggono lo store e
restano sincrone. Un file illeggibile non blocca l'avvio.

### D4 — Parametri

Ogni voce dichiara i livelli di ragionamento ammessi. Un modulo unico risolve i
parametri di una chiamata da modello, lavoro e scelta salvata. Regole OpenAI:
il livello si invia sempre, `none` compreso; la temperatura si invia solo con
livello `none` o con modelli che non ragionano. Tutti i modelli OpenAI passano
dalla Responses API, che accetta anche `max`.

Leggere una configurazione non la modifica: l'effetto che salva temperatura 0
all'apertura sparisce.

### D5 — Costo della lettura automatica

Il frontend conosce i prezzi, Rust scrive la riga di log. Il prezzo in vigore
accompagna il lavoro in coda e il costo si calcola a fine lettura. Le righe
precedenti senza costo restano ricalcolate.

### D6 — Migrazione

Una migrazione aggiunge colonne nullable per i parametri di memoria e lettura
automatica (workspace) e della lettura (documento). Nullo significa «valore
iniziale del lavoro». Nessuna tabella ricreata.

## Risks / Trade-offs

- models.dev è mantenuto dalla comunità e non garantisce stabilità: il formato
  si valida e un errore lascia l'elenco precedente.
- L'elenco di OpenAI dipende dai permessi della chiave: un modello assente è
  «non disponibile con questa chiave», non necessariamente spento.
