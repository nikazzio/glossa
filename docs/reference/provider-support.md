---
title: Servizi di traduzione
---

# Servizi di traduzione

Glossa integra servizi LLM remoti, Ollama ed endpoint compatibili con l’API
OpenAI. DeepL è disponibile come prima fase della modalità DeepL Hybrid.
La tabella descrive i ruoli implementati, senza classificare la qualità
dei modelli per marca.

| Provider | Configurazione | Ruolo |
| --- | --- | --- |
| Gemini | Chiave API e modello | Fasi LLM e valutazione |
| OpenAI | Chiave API e modello | Fasi LLM e valutazione |
| Anthropic | Chiave API e modello | Fasi LLM e valutazione |
| DeepSeek | Chiave API e modello | Fasi LLM e valutazione |
| DeepL | Chiave API e opzioni di traduzione | Prima traduzione in DeepL Hybrid |
| Ollama | URL del server e modello installato | Fasi LLM e valutazione |
| Custom | Profilo endpoint, modello e credenziali se richieste | Fasi compatibili con il servizio configurato |

## Configurazione delle credenziali

Apri **Impostazioni → Modelli**. Le chiavi sono conservate nel portachiavi
del sistema quando disponibile; se non è accessibile, Glossa usa un archivio
locale cifrato. Non sono incluse nei backup dell’applicazione.

Le richieste inviano al provider selezionato i testi e il contesto necessari
alla fase. Impostare Ollama per la traduzione non rende locali le altre
operazioni: verifica anche valutatore, rifinitura dei prompt ed eventuali
servizi della memoria. Un server Ollama configurato su un altro computer
riceve le richieste a quell’indirizzo.

## Elenco dei modelli

I modelli di OpenAI, Anthropic, Gemini e DeepSeek si aggiornano con **Sincronizza
modelli**, l’icona accanto a «Modelli» nella linguetta del servizio. Serve la
chiave. Il servizio dichiara quali modelli sono disponibili con quella chiave;
prezzi, contesto e capacità vengono da [models.dev](https://models.dev), un
catalogo pubblico mantenuto dalla comunità, che non riceve la chiave né i tuoi
dati. L’elenco resta sul computer e vale anche senza rete, fino alla
sincronizzazione successiva. Se una delle due fonti non risponde resta l’elenco
in uso.

- I modelli sono in ordine di generazione, dalla più recente, e poi dal meno caro.
- La **spunta** accanto a ogni modello decide se compare nelle scelte del
  programma. All’inizio sono attivi l’ultima generazione e i modelli già in uso;
  quelli arrivati con una sincronizzazione vanno attivati. Uno almeno resta
  attivo. Un modello in uso senza spunta resta scelto dov’è e continua a
  funzionare.
- Cambiando servizio viene proposto il meno caro fra quelli attivi.
- Restano fuori i modelli che non producono solo testo, le varianti per un solo
  mestiere e le copie datate dello stesso modello.
- Un modello in chiusura mostra un’icona con la data. La dichiarano OpenAI e
  Anthropic; Gemini e DeepSeek no.
- Con Gemini e DeepSeek un nome superato, a cui risponde ormai un altro modello,
  conta come non più disponibile.
- Un modello non più disponibile esce dagli elenchi. Dove era in uso rimane il
  suo nome con un avviso: il sostituto lo scegli tu.
- Un prezzo che la fonte non dichiara compare come non disponibile e il costo
  non viene stimato.

I modelli Ollama sono quelli installati e compaiono tutti.

### Servizi da provare

Anthropic, Gemini e DeepSeek seguono la documentazione ufficiale, ma sono stati
controllati solo con risposte simulate: **non sono ancora stati provati con una
chiave reale**. Sincronizzazione, ragionamento, temperatura e risposte lunghe
potrebbero non funzionare. Se hai una chiave e vuoi aiutare, prova un chunk o una
pagina e racconta l’esito in una
[segnalazione su GitHub](https://github.com/nikazzio/glossa/issues), indicando
servizio, modello e testo dell’errore. Non includere mai la chiave.

## Endpoint personalizzati

Un profilo Custom contiene nome, URL base, necessità di autenticazione e
relativa chiave. Nome e URL devono essere validi prima del salvataggio o del
test. Gli endpoint remoti richiedono HTTPS; HTTP è ammesso solo per
`localhost`, `127.0.0.1` e `::1`.

Nella fase seleziona Custom, scegli il profilo e inserisci l’identificativo
del modello. La compatibilità OpenAI riguarda il protocollo: non garantisce
che ogni endpoint supporti tutte le opzioni o gli stessi formati di risposta.
Usa il test di connessione e una prova su un chunk per verificare la
configurazione.

## Ollama

Installa Ollama e scarica un modello adatto al tuo hardware seguendo le
istruzioni della sua distribuzione. In Glossa configura l’URL del server e
aggiorna l’elenco dei modelli. Il server deve essere in esecuzione prima
dell’elaborazione; se la tua installazione non lo avvia automaticamente,
puoi avviarlo con `ollama serve`.

Prestazioni e capacità dipendono dal modello, dalla memoria disponibile e
dalla lunghezza delle richieste. Le opzioni di ragionamento vanno usate solo
con modelli che le supportano. Non è necessaria una chiave API per il normale
server locale.

## Scelta e diagnosi

Valuta un modello su passaggi rappresentativi del documento, considerando
fedeltà, registro, rispetto del glossario, latenza e consumo. Mantieni gli
stessi criteri mentre confronti le configurazioni. Disponibilità dei modelli,
quote e tariffe dipendono dal servizio; l’elenco dell’app non sostituisce
le condizioni del tuo account.

Per errori di connessione, quota o risposta, consulta
[Risoluzione dei problemi](./troubleshooting).
