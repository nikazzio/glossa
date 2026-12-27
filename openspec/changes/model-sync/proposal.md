# Proposal

## Why

L'elenco dei modelli è scritto nell'app: prezzi, disponibilità e capacità
invecchiano finché non esce una versione nuova. Modelli già spenti sono ancora
in uso senza che nulla lo dica. I controlli di ragionamento e temperatura non
corrispondono sempre a ciò che parte: «Off» lascia decidere il servizio, aprire
una fase può scrivere temperatura 0, e lettura automatica, memoria delle frasi e
«migliora prompt» non offrono alcun controllo.

## What Changes

- Comando **«Sincronizza modelli»** nelle Impostazioni di OpenAI, sul modello di
  quello delle lingue: la disponibilità e le date di chiusura vengono da OpenAI,
  con la chiave dell'utente; prezzi, contesto e capacità da models.dev. Senza
  rete resta l'ultimo elenco.
- Tolto l'interruttore dei modelli superati. Un modello non più disponibile
  esce dagli elenchi; dove è ancora in uso compare un avviso e il sostituto lo
  sceglie l'utente.
- I modelli in chiusura mostrano la data; i dati mancanti sono detti come tali.
- Ragionamento e temperatura in ogni chiamata a un modello: fasi, controllo
  qualità e coerenza, lettura automatica, memoria delle frasi, «migliora
  prompt». Ogni livello mostrato è quello inviato.
- Impostazione unica per «migliora prompt», con modello e parametri propri.
- Il costo di una lettura automatica si fissa quando avviene.
- Nuove pipeline e nuovi workspace partono da `gpt-6-luna` per la traduzione e
  la memoria delle frasi.

Valori iniziali approvati dal maintainer il 26 dicembre 2026:

| Lavoro | Ragionamento |
|---|---|
| Prima traduzione, revisione | basso |
| Formattazione | nessuno |
| Lettura automatica | basso |
| Controllo qualità, coerenza | medio |
| Memoria delle frasi, «migliora prompt» | basso |

Se il modello non ammette il livello, vale il più basso che ammette. La
temperatura parte da 0 dove il modello la accetta.

Altre scelte approvate: la lettura automatica prende i valori dal workspace e
si personalizza per documento, come il modello; controllo qualità e coerenza
restano insieme.

Fuori dal perimetro:

- sincronizzazione e correzione dei parametri di Anthropic, Gemini e DeepSeek
  (seconda PR);
- modelli delle misure della memoria (embedding);
- sostituzione automatica di un modello sparito;
- riscrittura dei costi e dei modelli già registrati nello storico.

Gli schemi di lettura automatica, memoria, avviso e «migliora prompt» sono stati
approvati dal maintainer.

## Capabilities

### New Capabilities

- `models`: elenco dei modelli, sincronizzazione, modelli in chiusura o
  spariti, ragionamento e temperatura.

### Modified Capabilities

- `transcription`: parametri della lettura automatica e costo fissato alla
  lettura.

## Impact

- Rete: due richieste solo quando si usa il comando, a OpenAI e a models.dev.
  A models.dev non arrivano la chiave né dati dell'utente.
- Dati: elenco sincronizzato in un file nella cartella dei dati; nuove colonne
  per i parametri nel database, senza modifiche ai dati esistenti.
- Guida in app, documentazione pubblica IT/EN, architettura.
