# Roadmap della beta privata

## Stato corrente

Glossa permette di cercare fonti in più biblioteche, conservarle e consultarle,
trascrivere con assistenza OCR, tradurre con glossari e memoria, revisionare ed
esportare. Sono integrati Studio di trascrizione e traduzione, contesto e
composizione dei prompt, lingue e varietà dell’opera, corpus con revisioni e
misure multiple, Home con casella di ricerca, Ricerca come voce autonoma e
Statistiche dentro Analisi. Le superfici condividono le regole
di leggibilità e il pannello OCR distingue la scelta dell’immagine dalle istruzioni.
Biblioteca, Trascrizioni e Traduzioni usano schede e tabelle comuni. Gallica / BnF
passa dal servizio che la BnF riserva ai programmi.

La beta serve al lavoro personale del maintainer. Si possono sostituire le
soluzioni sperimentali e rimuovere i percorsi superati. I documenti, le note,
le traduzioni e le raccolte usati per lavorare devono restare recuperabili.

## Percorso fino alla 2.0.0

**Lavoro in corso, con precedenza sui passi:** elenco dei modelli aggiornabile
dalle Impostazioni, con ragionamento e temperatura decidibili in ogni chiamata a
un modello. OpenAI è disponibile; restano Anthropic, Gemini e DeepSeek.

1. **Completare la Trascrizione.** L’importazione di PDF locali, con manifesto
   IIIF facoltativo, e l’estrazione delle pagine sono disponibili (#509).
   La Biblioteca permette di confrontare e unire due opere conservando le
   copie digitali distinte e le trascrizioni collegate (#510). Nella prova di
   riferimento, importare il PDF di Sanuto come opera, estrarre le pagine e
   leggerne una con OCR. Verificare anche confronto e unione di due opere.
   Lavorare sulla minuta, rivederla e ottenere un testo approvato, mantenendo
   note, dubbi e riferimenti alla carta (#502). Scegliere sui materiali reali
   quali fasi e controlli servono. Editor di pagina, prompt per
   documento e note separate sono già disponibili. Il passo si chiude quando si
   può consegnare un documento unico, con pagine in ordine, segni di pagina e
   note fedeli allo Studio (#500). Definire formato e destinazione in questo
   passaggio (#375).
2. **Applicare le decisioni al resto dell’app.** Portare l’editor condiviso
   nel testo di partenza e in quello tradotto, poi nella pagina della fonte in
   Biblioteca (#503). Portare il pannello dei prompt in Traduzione e verificare
   quali comandi e note possano essere condivisi. Collegare la trascrizione
   approvata alla traduzione conservando versione, fonte e workspace (#224, #189).
   Verificare su un’opera che si possa passare da testo approvato a traduzione,
   revisione ed export. Aggiornare guide e design system con ciascun intervento.
3. **Rivedere e snellire il codice.** Ripartire dall’app integrata dopo il
   passo 2. Eliminare editor e comandi sostituiti e duplicazioni. Il codice
   senza uso si toglie solo dopo aver controllato che nessuna issue lo preveda.
   Confrontare i rilievi rimasti su navigazione e interfaccia (#210, #485) con
   l’app attuale. La finestra si chiude con la X; controllare che non restino
   processi attivi (#495). Evitare strati di retrocompatibilità per i prototipi dismessi.
4. **Rilasciare la 2.0.0.** Provare il percorso completo sui materiali reali,
   anche dopo salvataggio, chiusura e riavvio. Verificare interruzione e ripresa,
   backup e recupero dei dati coperti, app installata sui sistemi supportati,
   guide IT/EN e controlli automatici. Il deposito e le credenziali richiedono
   conservazione separata. Il tag e la pubblicazione richiedono una decisione
   esplicita del maintainer. La PR automatica #386 prepara il rilascio.

Ogni modifica funzionale passa da una specifica OpenSpec approvata. Il lavoro
quotidiano resta pagina per pagina, con controllo a vista. La lettura in serie
(#499) e il contesto OCR dalle pagine vicine sono estensioni successive.

## Dopo la 2.0.0

Il primo intervento unisce tre operazioni su una scansione difficile:
migliorarne la leggibilità (#221), ritagliare un segno conservandone posizione
e fonte (#222), ritrovarlo e confrontarlo con altre occorrenze (#223). Scegliere
insieme il percorso e provare regolazioni di luce, contrasto, gamma e colori
sui materiali del maintainer. Il catalogo delle evidenze visive conserva
categorie, note e provenienza e si collega al corpus testuale (#208, #209).

Le sezioni seguenti raggruppano le altre richieste per ambito. L’ordine interno
si decide quando si riprende quell’ambito.

## Ricerca e Biblioteca

La ricerca persistente, i lavori per fonte/pagina, i risultati progressivi,
il monitor e i rilanci sono disponibili. La Biblioteca contiene il catalogo
personale; la ricerca esterna resta globale, il workspace è destinazione di
aggiunta e non filtro dei cataloghi remoti.

- #468: operatori booleani e filtri nativi verificati per biblioteca; distinguere
  restrizioni inviate al servizio dai filtri applicati ai risultati ricevuti.
- #487: ricerca nel testo delle pagine separata dalla ricerca nei metadati e
  comando «cerca in questo libro» dove supportato. Non promettere pagine o
  estratti quando il servizio non li restituisce.
- #397/#472: copertura delle fonti, prima Europa e poi grandi raccolte
  internazionali. Verificare capacità e limiti reali prima di rendere una fonte
  disponibile; nessun aggiramento dei controlli anti-bot o crawling massivo.
- Residui da valutare sui casi reali: filtri per campo, retry configurabili,
  archiviazione/eliminazione delle ricerche, paginazione server dei risultati,
  confronto affiancato delle occorrenze e riepiloghi per workspace.
- Deposito e metadati: rivalutare i residui di primo avvio, spazio
  libero, segnaposto cloud, spostamento, valori multipli e ottimizzazione per
  opera prima di implementarli. Le vecchie descrizioni non provano un’assenza attuale.

## Percorso fonte → trascrizione → traduzione

- #227: selezionare passaggi, pagine e sezioni anche multipagina; classificazione
  assistita con conferma, ricerca ibrida e analisi estese. Unità, revisioni,
  tag manuali, provenienza e misure multiple sono già nella fondazione.
- #391: motore locale FastEmbed e rigenerazione esplicita tramite coda, con
  modello, ambito, progresso ed errori visibili. Conservare le altre misure;
  confrontare solo provider/modello/dimensioni/profili compatibili.

## Interfaccia

- Trascrizione: il pulsante «Cancella» è in una posizione scomoda e poco curata;
  trovargli un posto migliore.
- Grandezza dell’app: su un portatile ad alta risoluzione tutto appare
  piccolissimo. Trovare un modo per ingrandire l’intera interfaccia in proporzione.

## Export, portabilità e Analisi

- #225: Export Studio contestuale, profili e risultati tracciati; formati
  base scelti dai casi d’uso, senza aspettare tutte le estensioni di #192.
- #434: esportare/importare un workspace come nuovo contesto, rigenerando
  identificatori e collegamenti senza sovrascrivere gli altri. È distinto dal
  backup dell’intera app e non è un lavoro piccolo.
- Import CSV dei glossari nel backend: residuo da affrontare nel percorso export/import.
- #379: oltre alle Statistiche presenti, esplorazione filtrabile, accesso
  agli oggetti di origine, confronti controllati e viste salvate.
- #382/#380/#381: allineamento semantico, dataset versionati e modelli locali;
  priorità da definire sui materiali reali.
  L’addestramento resta esterno. Confronti fra testimoni, vocabolari multilingui
  e tag automatici sono estensioni successive.

## Rimandati e manutenzione

- #469: traduzione nella coda persistente. Rimandati anche sblocco dei prompt
  con chunk già tradotti e ulteriori rifiniture UI/UX delle traduzioni.
- #408: monitorare le eccezioni rkyv e SQLite (`libsqlite3-sys` bloccata da
  `tauri-plugin-sql`/`sqlx` 0.8); riesaminarle a ogni aggiornamento upstream.
  Motivazioni e criteri di rimozione in ARCHITECTURE; nessun monitor automatico configurato.
- Aggiornamenti di librerie rimandati, per rischio:
  - medio: `quick-xml` (import Word, ricerca Gallica/MDZ), `reqwest` (tutte le
    chiamate di rete), `schemars` (schemi delle risposte strutturate), `rand`;
    interfaccia: `lucide-react` 1, `@iconify-icons/game-icons` 2, `react-i18next`,
    `motion`; strumenti: Vitest 5, jsdom, jest-dom;
  - alto: `aes-gcm`/`argon2` (cifratura di backup e chiavi) e `keyring` 4
    (chiavi API salvate), da provare con backup e chiavi reali;
  - TypeScript 7 quando gli strumenti lo supportano; `@types/node` resta sulla
    versione di Node usata;
  - bloccati: `sqlx`, `rusqlite`, `libsqlite3-sys`, `gtk` (legato a Tauri).
- #410/#402: evoluzione delle risposte strutturate senza duplicare il contratto esistente.
- #513: aggiornare Glossa dall’app; il plugin è già nelle build di release per
  questa funzione. #496: posizione del comando, oggi nella guida. Nelle versioni
  installate la CSP non ammette `api.github.com`: verificare il controllo.
- Da valutare separatamente: anteprima di audit/coerenza sul chunk, fasi configurabili.
- #186/#446: Scriptoria resta riferimento tecnico; #404 raccoglie
  gli approfondimenti bibliografici sulle fonti antiche.
- Nuovi formati, cloud, varianti dei prompt e altre estensioni restano nel backlog.

- Traduzione e prompt: elaborazione di gruppi di file o chunk (#24, #167),
  DeepL Pro (#287), confronto di modelli (#6), riferimenti, variabili, storico
  e suggerimenti per i prompt (#12, #16, #17, #18), storico dei cambiamenti
  manuali (#141) e documenti cloud (#52).
