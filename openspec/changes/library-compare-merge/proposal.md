# Proposal

## Why

Due schede del 1610 descrivono lo stesso manifesto Gallica. Una consente di leggere le 128 viste della biblioteca, l’altra contiene un PDF di 130 pagine già estratte. Lo studioso deve poter riconoscere queste differenze dal catalogo, consultarle affiancate e decidere se tenere una sola scheda.

## What Changes

- Griglia a schede verticali, elenco con identità bibliografica e disponibilità separate, tabella con colonne ordinabili nei due versi.
- Confronto in sola lettura fra due opere, motivazione verificabile e anteprima modificabile del risultato.
- Unione su conferma esplicita, con conservazione di tutte le copie, dei dati di origine e del lavoro collegato alle pagine.
- Più PDF consultabili nella stessa scheda, ognuno con i propri comandi e le proprie estrazioni.

Il confronto fra più di due opere, la deduplicazione fisica e la ricostruzione delle corrispondenze fra pagine di scansioni diverse restano fuori perimetro. La disposizione delle tre viste e del confronto segue l’anteprima approvata. Non restano scelte di prodotto aperte.

## Capabilities

### New Capabilities

- `library`: presentazione del catalogo, confronto e unione di opere nella Biblioteca. Estende l’area già proposta con l’importazione PDF della PR #509.

### Modified Capabilities

- `transcription`: apertura e navigazione delle pagine originali quando più copie o più trascrizioni convivono sulla stessa scheda.

## Impact

Catalogo, pannello Copie, visore, Studio, lavori, database, backup e ripristino. Le verifiche usano un deposito di prova indipendente dal catalogo personale. La guida in app, la guida pubblica, l’architettura e il design system accompagnano il comportamento.
