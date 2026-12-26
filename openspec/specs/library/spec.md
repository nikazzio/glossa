# library Specification

## Purpose
La Biblioteca raccoglie le opere su cui lo studioso lavora, con i loro dati, le
copie digitali, le immagini scaricate e il lavoro che ne nasce.

## Requirements

### Requirement: Dettagli di un'opera nel catalogo

La Biblioteca SHALL mostrare i dettagli di un'opera a destra della sua scheda:
dati dell'opera, trascrizioni e traduzioni che ne sono nate con il loro
avanzamento, copie con pagine e spazio occupato.

#### Scenario: Copertine

- **WHEN** lo studioso apre i dettagli di una copertina e c'è posto per due schede
- **THEN** la scheda si allarga a destra, le altre scorrono e l'altezza resta uguale

#### Scenario: Copertina sul bordo destro

- **WHEN** lo studioso apre i dettagli di una copertina nell'ultima colonna
- **THEN** la copertina resta dov'è e i dettagli si aprono a sinistra
- **AND** la scheda accanto passa alla riga dopo con un movimento visibile

#### Scenario: Una sola colonna

- **WHEN** la finestra ha posto per una scheda sola
- **THEN** i dettagli compaiono sotto la scheda

#### Scenario: Lavoro collegato

- **WHEN** lo studioso sceglie una trascrizione o una traduzione nei dettagli
- **THEN** Glossa la apre

### Requirement: Risoluzione delle immagini di Gallica

Glossa SHALL chiedere le pagine intere di Gallica nella forma che dà più pixel
entro la misura scelta e SHALL mostrare i pixel ricevuti, non quelli dichiarati.

#### Scenario: Download

- **WHEN** lo studioso scarica un'opera di Gallica
- **THEN** la scheda mostra i pixel della pagina più grande ricevuta
- **AND** il suggerimento spiega il limite delle pagine intere

#### Scenario: Zoom

- **WHEN** lo studioso ingrandisce una pagina online nel visore
- **THEN** vede il dettaglio della scansione originale

### Requirement: Stessa opera sui due indirizzi

Il confronto fra opere SHALL riconoscere lo stesso ARK sia nell'indirizzo del
sito sia in quello del servizio.

#### Scenario: Due schede della stessa opera

- **WHEN** due schede portano lo stesso ARK con indirizzi diversi
- **THEN** il confronto le riconosce come la stessa digitalizzazione
