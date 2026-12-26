# Spec Delta

## ADDED Requirements

### Requirement: Un comando spento dice perché

Un comando che non si può usare SHALL restare visibile e raggiungibile da
tastiera, SHALL non agire e SHALL indicare il motivo quando dipende da un dato
o da una condizione.

#### Scenario: Estrazione delle frasi

- **WHEN** la traduzione del chunk non è verificata
- **THEN** il comando di estrazione è spento e dice di verificarla prima

### Requirement: Cataloghi con la stessa tabella

Le tabelle di Biblioteca, Trascrizioni e Traduzioni SHALL avere l'intestazione
ferma e l'ordine invertibile con un secondo clic sulla stessa colonna.

#### Scenario: Ordine inverso

- **WHEN** lo studioso clicca due volte la stessa intestazione
- **THEN** l'ordine si inverte e le voci senza il dato restano in fondo
