# Tasks

## 1. Sincronizzazione OpenAI

- [x] 1.1 Comandi per scaricare, leggere e salvare l'elenco; la chiave va solo a OpenAI. Verifica: test Rust con server finto (successo, 401, formato non valido, chiave non inviata a models.dev) e su salvataggio.
- [x] 1.2 Validazione e unione delle due fonti con le esclusioni di D1. Verifica: test Vitest.
- [x] 1.3 Catalogo in memoria caricato all'avvio; elenco incluso aggiornato con dati verificati. Verifica: test Vitest.
- [x] 1.4 Comando, esito e data nelle Impostazioni; modelli raggruppati per famiglia. Verifica: test Vitest del componente.
- [x] 1.5 Prova di Niki con la sua chiave dall'app. Verifica: elenco aggiornato e formato di OpenAI confermato.

## 2. Schemi dell'interfaccia (approvazione prima del codice)

- [x] 2.1 Schemi di: parametri in lettura automatica e memoria, avviso per modello non disponibile, impostazione di «migliora prompt». Verifica: approvazione di Niki in chat.

## 3. Parametri

- [x] 3.1 Risoluzione unica di ragionamento e temperatura per modello e lavoro. Verifica: test Vitest su livelli, valori iniziali e temperatura.
- [x] 3.2 Richieste OpenAI: livello sempre esplicito, `max`, temperatura condizionata, Responses API per tutti i modelli. Verifica: test Rust sul contenuto delle richieste.
- [x] 3.3 Fasi, controllo qualità e coerenza; nessun salvataggio all'apertura. Verifica: test Vitest.
- [x] 3.4 Migrazione e parametri di memoria delle frasi e lettura automatica. Verifica: test della migrazione e delle richieste.
- [x] 3.5 Impostazione unica di «migliora prompt». Verifica: test Vitest e Rust.

## 4. Modelli spariti e costi

- [x] 4.1 Avviso dove è configurato un modello non disponibile; tolto l'interruttore dei superati. Verifica: test Vitest per ogni schermata di scelta.
- [x] 4.2 Un modello inesistente non viene ritentato e il messaggio lo dice. Verifica: test Vitest e Rust.
- [x] 4.3 Costo della lettura fissato; sconto della cache dal catalogo anche nella provenienza. Verifica: test Rust e Vitest.
- [x] 4.4 Nuovi modelli predefiniti. Verifica: test Vitest.
- [x] 4.5 Ordine per generazione e spunta dei modelli da proporre. Verifica: test Vitest.

## 5. Documentazione

- [x] 5.1 Guida in-app IT/EN. Verifica: sezione visibile.
- [x] 5.2 Documentazione pubblica IT/EN. Verifica: `npx vitepress build docs`.
- [x] 5.3 Architettura, design system e roadmap. Verifica: rilettura.

## 6. Verifica finale

- [x] 6.1 Una sola verifica completa: lint, test frontend, fmt, clippy, test backend.
- [x] 6.2 Prova dal vivo di Niki.

Commit, PR e archivio del change solo su richiesta di Niki.
