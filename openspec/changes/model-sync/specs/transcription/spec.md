# Spec Delta

## ADDED Requirements

### Requirement: Parametri della lettura automatica

Ragionamento e temperatura della lettura automatica SHALL venire dal workspace e
SHALL poter essere personalizzati per il singolo documento con lo stesso comando
che personalizza servizio e modello.

#### Scenario: Personalizzare un documento
- **WHEN** si personalizza un documento e si alza il ragionamento
- **THEN** cambia solo per le letture di quel documento

#### Scenario: Tornare al workspace
- **WHEN** il documento torna a seguire il workspace
- **THEN** servizio, modello e parametri sono quelli del workspace

### Requirement: Costo della lettura fissato

Il costo stimato di una lettura SHALL essere calcolato con i prezzi in vigore
quando è stata avviata e SHALL NOT cambiare con gli aggiornamenti successivi
dell'elenco dei modelli.

#### Scenario: Prezzo cambiato dopo la lettura
- **WHEN** una sincronizzazione cambia il prezzo di un modello
- **THEN** il costo delle letture già registrate resta uguale
