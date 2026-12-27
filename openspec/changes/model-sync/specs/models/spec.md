# Spec Delta

## Purpose

I modelli che Glossa può usare: da dove viene l'elenco, come si aggiorna, cosa
succede quando un modello sparisce e quali parametri accompagna ogni chiamata.

## ADDED Requirements

### Requirement: Sincronizzare i modelli di OpenAI

Le Impostazioni di OpenAI SHALL offrire «Sincronizza modelli». L'elenco SHALL
contenere i modelli di testo disponibili con la chiave dell'utente, con prezzo,
contesto e capacità. Al termine Glossa SHALL dire quanti modelli sono stati
aggiunti e quanti tolti, e mostrare la data dell'ultima sincronizzazione.

#### Scenario: Sincronizzazione riuscita
- **WHEN** la chiave è configurata e l'utente sincronizza
- **THEN** l'elenco si aggiorna in tutte le schermate senza riavviare
- **AND** resta disponibile al riavvio, anche senza rete

#### Scenario: Una fonte non risponde
- **WHEN** OpenAI o models.dev non risponde, o risponde in un formato non valido
- **THEN** Glossa mostra un errore e l'elenco precedente resta intero

#### Scenario: Chiave assente
- **WHEN** la chiave di OpenAI non è configurata
- **THEN** il comando è spento e il suggerimento dice che serve la chiave

### Requirement: Dati mancanti e chiusure dichiarati

Un dato che le fonti non forniscono SHALL essere detto come non disponibile, mai
sostituito con un valore inventato. Un modello con una data di chiusura SHALL
mostrarla negli elenchi delle Impostazioni e dove è selezionato.

#### Scenario: Modello in chiusura
- **WHEN** OpenAI dichiara una data di chiusura per un modello
- **THEN** accanto al modello compare quella data

### Requirement: Modello non più disponibile

Un modello assente dall'elenco SHALL NOT essere proposto. Dove una
configurazione lo usa ancora, Glossa SHALL continuare a mostrarne il nome con un
avviso e SHALL lasciare all'utente la scelta del sostituto. Glossa MUST NOT
sostituirlo da sola, né mostrare al suo posto un altro modello.

#### Scenario: Memoria delle frasi con un modello sparito
- **WHEN** il workspace usa un modello non più in elenco
- **THEN** le impostazioni mostrano quel nome con l'avviso, non il primo modello dell'elenco

#### Scenario: Storico
- **WHEN** un modello sparisce dall'elenco
- **THEN** log, provenienza e costi già registrati non cambiano

### Requirement: Ragionamento mostrato uguale a quello inviato

Ogni chiamata a un modello che ragiona SHALL offrire solo i livelli ammessi da
quel modello e SHALL inviare il livello mostrato. «Off» SHALL comparire solo dove
il ragionamento si può spegnere, e SHALL spegnerlo. Cambiando modello, un livello
non ammesso SHALL diventare il più basso ammesso.

#### Scenario: Modello che non si può spegnere
- **WHEN** è scelto `gpt-6.2-sol`
- **THEN** «Off» non compare e il livello più basso è «basso»

#### Scenario: Ragionamento spento
- **WHEN** è scelto «Off» su un modello che lo ammette
- **THEN** la richiesta chiede esplicitamente nessun ragionamento

### Requirement: Temperatura solo dove ha effetto

La temperatura SHALL essere modificabile solo quando modello e livello di
ragionamento la accettano; altrimenti il controllo SHALL essere spento, il
suggerimento SHALL spiegare il motivo e il valore SHALL NOT essere inviato.
Aprire una schermata MUST NOT modificare la configurazione.

#### Scenario: Temperatura con ragionamento attivo
- **WHEN** un modello OpenAI ragiona
- **THEN** la temperatura è spenta con la spiegazione e non viene inviata

#### Scenario: Livelli non ancora dichiarati
- **WHEN** un modello OpenAI ragiona ma l'elenco non ne dichiara i livelli
- **THEN** la temperatura è spenta con la spiegazione e non viene inviata

#### Scenario: Apertura senza modifiche
- **WHEN** l'utente apre una fase e la richiude
- **THEN** la pipeline salvata è identica a prima

### Requirement: Valori iniziali per lavoro

Dove l'utente non ha scelto, il ragionamento SHALL essere: basso per prima
traduzione, revisione, lettura automatica, memoria delle frasi e «migliora
prompt»; nessuno per la formattazione; medio per controllo qualità e coerenza.
La temperatura SHALL partire da 0 dove è accettata. Il valore in vigore SHALL
essere visibile.

#### Scenario: Livello non ammesso
- **WHEN** la formattazione usa un modello che non ammette «Off»
- **THEN** parte e si vede il livello più basso ammesso

### Requirement: Impostazione unica di «migliora prompt»

«Migliora prompt» SHALL usare lo stesso modello e gli stessi parametri in tutta
l'app, scelti nelle Impostazioni.

#### Scenario: Uso da schermate diverse
- **WHEN** si migliora il prompt di una fase e poi quello della lettura automatica
- **THEN** le due richieste usano il modello scelto nelle Impostazioni

### Requirement: Valori iniziali delle spunte

All'inizio SHALL avere la spunta l'ultima generazione di ogni servizio e i
modelli già in uso. Un modello arrivato con una sincronizzazione SHALL essere
senza spunta e SHALL essere nominato nell'esito.

#### Scenario: Modello nuovo
- **WHEN** una sincronizzazione aggiunge un modello
- **THEN** il modello compare nelle Impostazioni senza spunta e l'esito lo nomina

### Requirement: Scegliere quali modelli proporre

Le Impostazioni SHALL mostrare tutti i modelli di un servizio, dalla generazione
più recente e poi dal meno caro, ognuno con una spunta. Le scelte del programma
SHALL proporre solo quelli con la spunta, più quello già in uso in quel punto.
Almeno uno per servizio SHALL restare con la spunta.

#### Scenario: Cambio di servizio
- **WHEN** si passa a un altro servizio
- **THEN** viene proposto il meno caro fra i suoi modelli con la spunta

#### Scenario: Togliere la spunta a un modello in uso
- **WHEN** si toglie la spunta a un modello scelto in una fase
- **THEN** la fase continua a mostrarlo e a usarlo, e altrove non viene proposto
