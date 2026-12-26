# Spec Delta

## ADDED Requirements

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
