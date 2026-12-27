# Proposal

## Why

La sincronizzazione e i parametri verificati valgono solo per OpenAI. Per
Anthropic, Gemini e DeepSeek l'elenco è fermo a luglio 2026: mancano i modelli
usciti dopo, alcuni di quelli proposti sono stati ritirati e i prezzi sono
cambiati. I controlli non corrispondono a ciò che parte:

- Anthropic: il ragionamento non viene inviato; la temperatura si può scegliere
  anche sui modelli che la rifiutano; la risposta si ferma a 8.192 token, e il
  ragionamento conta in quel limite.
- Gemini: «Off» compare anche dove non spegne nulla; la chiave viaggia
  nell'indirizzo e può finire in errori e log.
- DeepSeek: senza una scelta compare «Off», ma il servizio ragiona a livello
  alto; «Medio» e «Molto alto» valgono in realtà «Alto»; manca «Max». Senza un
  limite dichiarato la risposta si ferma a 8.000 token quando non ragiona.

## What Changes

- «Sincronizza modelli» per Anthropic, Gemini e DeepSeek, con le regole di
  OpenAI: disponibilità dal servizio con la chiave dell'utente, prezzi e
  capacità da models.dev.
- Solo i livelli di ragionamento ammessi da ogni modello, sempre inviati. Nuovo
  livello «Minimo», il più basso di alcuni modelli Gemini.
- Temperatura solo dove il modello la usa.
- Limite di risposta uguale al massimo dichiarato dal modello.
- Chiave Gemini solo nell'intestazione della richiesta.
- Elenco incluso nell'app aggiornato per i tre servizi.

Fuori dal perimetro:

- embedding;
- passaggio di Gemini alla nuova Interactions API: `generateContent` resta
  supportata;
- correzione dei costi già registrati nello storico.

## Capabilities

### Modified Capabilities

- `models`: sincronizzazione, ragionamento, temperatura e limite di risposta di
  Anthropic, Gemini e DeepSeek.

## Impact

- Rete: due richieste per servizio, solo con il comando. La chiave va solo al
  suo servizio.
- Dati: un file per servizio nella cartella dei dati. Nessuna migrazione.
- Guida in app, documentazione pubblica IT/EN, architettura, roadmap.
