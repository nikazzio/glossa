# Spec Delta

## ADDED Requirements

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
