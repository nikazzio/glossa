# Proposal

## Why

Gallica risponde 403 alle richieste di Glossa: ricerca, apertura, lettura e
download non funzionano. La BnF chiede ai programmi di usare `openapi.bnf.fr`
(<https://api.bnf.fr/fr/migrer-vers-les-nouveaux-points-dacces-gallica>).
Lavori collegati: #397, #468.

## What Changes

- Gallica resta una biblioteca sola, si chiama «Gallica / BnF» e passa agli indirizzi ufficiali per
  ricerca, opere, immagini e copertine. I collegamenti al sito restano.
- Glossa rispetta i limiti al minuto della BnF e aspetta quando li raggiunge.
- Un rifiuto si dice come tale, senza riprovare, e indica l'importazione del PDF.
- Il download chiede la forma con più pixel e mostra quelli ricevuti; lo zoom nel
  visore mostra il dettaglio pieno.
- Nei risultati, pagine e misura della scansione si leggono aprendo la riga.

## Fuori perimetro

- Conversione delle opere già salvate: script una tantum sui dati del maintainer.
- Pagine intere a piena risoluzione: la BnF non le consegna, e Glossa non le
  ricompone dai ritagli.
- Ricerca nel testo delle pagine (#487).

## Capabilities

### Modified Capabilities

- `library`, `search`

## Impact

Motore di rete, visore, scaricamento, testi IT/EN, guide. Nessuna migrazione.
