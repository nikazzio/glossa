# Design

## Context

Riferimenti: change `model-sync` (D1–D4). Fonti lette il 27 dicembre 2026:
documentazione ufficiale di Anthropic, Google e DeepSeek, `models.dev/api.json`.

## Decisions

### D1 — Chiave Gemini

`x-goog-api-key` al posto di `?key=` in `generateContent`,
`streamGenerateContent` e `cachedContents`: gli esempi ufficiali usano
l'intestazione. Vale anche per l'elenco dei modelli: con una chiave finta
nell'intestazione il servizio risponde «API key not valid».
`format_transport_error` toglie l'indirizzo dagli errori di rete di tutti.

### D2 — Fonti

| Servizio | Elenco | Autenticazione | Id | Chiusura |
|---|---|---|---|---|
| Anthropic | `/v1/models?limit=1000` | `x-api-key` | `data[].id` | `retires_at` |
| Gemini | `/v1beta/models?pageSize=1000` | vedi D1 | `models[].name` senza `models/` | non dichiarata |
| DeepSeek | `/models` | Bearer | `data[].id` | non dichiarata |

Per models.dev la sezione di Gemini si chiama `google`. Regole per servizio:

- Anthropic: esclusa la copia con data se esiste l'id senza data.
- Gemini: solo `gemini-*` con `generateContent`; esclusi alias `*-latest`,
  `*-customtools`, immagini, audio, embedding.
- Gemini e DeepSeek: un nome `deprecated` in models.dev è ancora accettato, ma
  il servizio risponde con un altro modello. Non si propone.

### D3 — Parametri

`resolveOpenAiTuning` diventa la regola unica per tutti i servizi con catalogo.
Le voci dichiarano `reasoningEfforts` e `outputLimit`. `none` si aggiunge se
models.dev dichiara `toggle`. Nuovo livello `minimal`, tra `none` e `low`.

| Servizio | `none` | Altri livelli |
|---|---|---|
| Anthropic, con `effort` | `thinking: disabled` | `thinking: adaptive` e `output_config.effort` |
| Anthropic, solo budget (Haiku 4.5) | `thinking: disabled` | `thinking: enabled` con budget |
| Gemini 2.5 | `thinkingBudget: 0` | `thinkingBudget` |
| Gemini 3 e successivi | non ammesso | `thinkingLevel` |
| DeepSeek | `reasoning_effort: none` | `reasoning_effort` |

`thinkingBudget` e `thinkingLevel` non si inviano mai insieme. `output_config`
può contenere insieme `effort` e `format`.

Scelte del maintainer: resta la regola del livello più basso (DeepSeek parte da
`none` nel controllo qualità) e le spunte già salvate non cambiano. Dove la
temperatura è ammessa parte da «auto», come prima.

Temperatura: Claude fino alla 4.6 e DeepSeek solo con `none`; Claude dalla 4.7
mai; Gemini solo 2.5, 3 e 3.1, perché dalla 3.5 Google chiede di toglierla
(models.dev la dichiara ancora accettata: prevale Google).

### D4 — Limite di risposta

Anthropic (`max_tokens`) e DeepSeek (`max_tokens`): massimo del modello, che
comprende il ragionamento. È un tetto, non un consumo. Per un modello senza dato
resta il valore attuale. Gemini, se omesso, usa già il massimo del modello.
L'attesa massima di cinque minuti non cambia.

### D5 — Risposta Gemini

Il testo si legge da tutte le parti non segnate `thought`, non solo dalla prima.
La cache esplicita non si chiede ai modelli Gemini 4, che non la offrono.

## Risks / Trade-offs

- Verifiche solo con server finto dove manca una chiave dell'utente.
- Non è verificato se `candidatesTokenCount` di Gemini comprende il ragionamento:
  i token in uscita si ricavano dal totale meno quelli in ingresso, corretto in
  entrambi i casi.
- Anthropic non dichiara se `anthropic-version: 2023-06-01` accetta `effort` e
  `adaptive` sui modelli più recenti. La versione nuova rifiuta la temperatura
  anche sui modelli che oggi la accettano, quindi si resta su quella attuale e
  si prova.
