# Spec Delta

## ADDED Requirements

### Requirement: Sincronizzare i modelli di Anthropic, Gemini e DeepSeek

Le Impostazioni di Anthropic, Gemini e DeepSeek SHALL offrire «Sincronizza
modelli» con lo stesso comportamento di OpenAI. La chiave SHALL essere inviata
solo al servizio a cui appartiene.

#### Scenario: Sincronizzazione di un servizio
- **WHEN** l'utente sincronizza un servizio
- **THEN** cambia solo l'elenco di quel servizio

#### Scenario: Nome ritirato ma ancora accettato
- **WHEN** un servizio risponde a un vecchio nome con un altro modello
- **THEN** quel nome non viene proposto e, dove è in uso, compare l'avviso

#### Scenario: Data di chiusura non dichiarata
- **WHEN** l'elenco del servizio non contiene date di chiusura
- **THEN** Glossa non ne mostra una

### Requirement: Ragionamento inviato a ogni servizio

Per ogni modello in elenco Glossa SHALL mostrare solo i livelli ammessi e SHALL
inviare quello mostrato, anche quando l'utente non ha scelto.

#### Scenario: DeepSeek senza scelta
- **WHEN** l'utente non ha scelto un livello per la prima traduzione
- **THEN** si vede «Basso» e la richiesta chiede il livello basso

#### Scenario: Gemini che non si spegne
- **WHEN** è scelto un modello Gemini 3 o successivo
- **THEN** «Off» non compare

### Requirement: Temperatura rifiutata o ignorata

Dove il modello rifiuta o ignora la temperatura, il controllo SHALL essere spento
con la spiegazione e il valore SHALL NOT essere inviato.

#### Scenario: Claude recente
- **WHEN** è scelto un modello Claude dalla 4.7 in poi
- **THEN** la temperatura è spenta e non viene inviata

### Requirement: Risposte lunghe intere

Glossa SHALL chiedere come limite di risposta il massimo dichiarato dal modello.

#### Scenario: Pagina densa con Claude
- **WHEN** la lettura di una pagina supera 8.192 token ma non il massimo del modello
- **THEN** il testo arriva intero

### Requirement: Chiave fuori da errori e log

Nessun messaggio di errore o log SHALL contenere una chiave.

#### Scenario: Connessione a Gemini fallita
- **WHEN** la richiesta a Gemini non riesce
- **THEN** l'errore mostrato e registrato non contiene la chiave
