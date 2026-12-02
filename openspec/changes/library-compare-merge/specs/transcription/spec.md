# Spec Delta

## ADDED Requirements

### Requirement: Identità delle pagine dopo l’unione delle opere

Lo Studio SHALL riaprire ciascuna trascrizione sulla copia originaria. Una sequenza diversa SHALL consentire la navigazione sincronizzata soltanto se è verificata la relazione fra il PDF e le sue pagine estratte. La sola uguaglianza dei conteggi è insufficiente.

#### Scenario: Due documenti con numerazione uguale
- **WHEN** si uniscono due opere che hanno ciascuna una trascrizione della pagina 7
- **THEN** entrambe compaiono fra i lavori e ciascuna riapre la propria pagina 7 con testo, revisioni, note, approvazioni e storico OCR nel workspace originario.

#### Scenario: Pagina priva di collegamento individuale
- **WHEN** il segmento si identifica tramite la sua posizione nella copia di origine
- **THEN** la stessa coppia di copia e posizione resta utilizzabile dopo l’unione. La lettura di un’altra sequenza mantiene indipendente la posizione di scrittura.
