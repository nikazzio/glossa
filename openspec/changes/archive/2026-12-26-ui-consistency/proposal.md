# Proposal

## Why

Le aree di Glossa mostrano la stessa cosa in modi diversi: comandi spenti senza
motivo, icone diverse per la stessa azione, tabelle e copertine diverse, più nomi
per lo stesso oggetto. In Biblioteca i dettagli allungano la scheda e mostrano
soprattutto dati tecnici. Origine: #485, #210.

## What Changes

- **Biblioteca**: i dettagli si aprono a destra; mostrano dati dell'opera, lavoro
  collegato e copie in breve. Le copertine hanno tutte la stessa altezza.
- **Cataloghi**: stessa scheda e stessa tabella, con ordine inverso, in
  Biblioteca, Trascrizioni e Traduzioni.
- **Studio di traduzione**: comando dello scorrimento sincronizzato sempre in vista.
- **Comandi**: uno spento resta raggiungibile da tastiera e dice perché.
- **Panoramica del workspace**: rinomina, spostamento ed eliminazione di traduzioni
  e trascrizioni.
- **Parole**: chunk, glossario, raccolta, memoria di frasi (scelte dal maintainer).
- **Schermate riportate ai pezzi comuni**: memoria di frasi del workspace,
  esportazione, estrazione di un termine, ripresa di un lancio interrotto, primo
  workspace, confronto fra opere, panoramica del workspace.

## Fuori perimetro

- Editor unico, pannello del prompt e note condivise nella Traduzione (#503).

## Capabilities

### Modified Capabilities

- `library`, `navigation`

## Impact

Interfaccia, testi IT/EN, guida e documentazione. Nessuna migrazione.
