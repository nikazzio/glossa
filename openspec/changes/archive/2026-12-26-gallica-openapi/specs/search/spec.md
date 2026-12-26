# Spec Delta

## ADDED Requirements

### Requirement: Cercare e aprire le opere di Gallica

Glossa SHALL cercare e aprire le opere di Gallica dal servizio che la BnF riserva
ai programmi, presentandosi con il proprio nome. Identificativi, ARK e indirizzi
copiati dal sito SHALL continuare a essere riconosciuti.

#### Scenario: Indirizzo copiato dal sito

- **WHEN** lo studioso incolla l'indirizzo di un'opera di Gallica
- **THEN** Glossa la riconosce e la apre

#### Scenario: Limite al minuto raggiunto

- **WHEN** le richieste raggiungono il limite della BnF
- **THEN** Glossa aspetta, oppure dice che la biblioteca chiede di rallentare

#### Scenario: Richiesta rifiutata

- **WHEN** Gallica rifiuta una richiesta
- **THEN** Glossa lo dice, non riprova da sola e indica come importare il PDF
