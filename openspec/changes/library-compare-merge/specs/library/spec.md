# Spec Delta

## Purpose

La Biblioteca permette di riconoscere le edizioni, confrontare due schede e riunire le loro copie digitali conservando il lavoro dello studioso.

## ADDED Requirements

### Requirement: Leggibilità del catalogo

Glossa SHALL presentare copertine verticali di larghezza limitata anche con un solo risultato, autore e anno leggibili, titolo editoriale e dati di stampa. In elenco SHALL separare identità, disponibilità per copia, collegamenti e lavoro in corso. Risoluzioni, spazio e avanzamento SHALL restare accessibili anche da tastiera.

#### Scenario: Identità simili e disponibilità diverse
- **WHEN** si consultano due edizioni con titoli lunghi e quasi identici
- **THEN** autore e anno restano distinguibili e il catalogo indica a quale copia appartiene ogni conteggio.

### Requirement: Ordinamento nelle tre viste

La tabella SHALL offrire intestazioni ferme e ordinabili per autore, titolo, anno, dati di stampa, biblioteca, pagine, disponibilità e fase. Il verso SHALL essere visibile e annunciato. Ordinamento e selezione SHALL sopravvivere al cambio vista.

#### Scenario: Invertire una colonna raggruppata
- **WHEN** si preme due volte Anno
- **THEN** il secondo clic inverte il primo ordinamento entro ogni gruppo, i valori mancanti restano ultimi e il selettore comune riflette la scelta.

#### Scenario: Apertura di una vista salvata precedente
- **WHEN** la vista contiene un criterio senza direzione
- **THEN** mantiene il precedente ordine, compresi gli ordini cronologici dal più recente.

### Requirement: Confronto motivato fra due opere

La barra comune SHALL aprire un confronto in sola lettura per due schede distinte e spiegare il numero richiesto per ogni altra selezione non vuota. Ogni fatto SHALL mostrare i due valori, la provenienza e lo stato. I quattro giudizi sono «Stessa digitalizzazione dichiarata», «Probabile stessa opera o edizione», «Dati insufficienti» e «Differenze rilevanti». Tutti SHALL consentire l’unione.

#### Scenario: Stessa provenienza dichiarata
- **WHEN** la sequenza indica bpt6k3282120 e il manifesto allegato al PDF indica lo stesso identificativo
- **THEN** Glossa spiega la concordanza e mostra separatamente le 128 viste e le 130 pagine.

#### Scenario: Titolo simile con differenze bibliografiche
- **WHEN** il confronto comprende la scheda del 1609 con bpt6k8704173s
- **THEN** mostra gli anni, i primi autori e le identità diverse, distinguendo la segnatura disponibile solo in una fonte da due segnature effettivamente discordanti.

#### Scenario: Informazioni parziali
- **WHEN** le due schede condividono soltanto un titolo simile
- **THEN** Glossa indica quali prove mancano e distingue un dato assente da uno in verifica o illeggibile.

### Requirement: Anteprima e scelta per campo

Glossa SHALL affiancare le schede, mostrare ragioni, copie, lavoro e risultato in sezioni richiudibili. Ogni scelta proposta SHALL avere un motivo. Per ciascun conflitto importante lo studioso SHALL poter scegliere il valore da mostrare, conservando originali e correzioni di entrambe le opere.

#### Scenario: Due correzioni manuali incompatibili
- **WHEN** lo studioso sceglie titolo da una scheda e anno dall’altra
- **THEN** l’anteprima riflette entrambe le scelte e mostra le fonti originali.

#### Scenario: Uscita senza unione
- **WHEN** si sceglie Tieni entrambe, si chiude il confronto oppure si preme Esc
- **THEN** si ritorna alla selezione senza scritture, download o estrazioni.

### Requirement: Conservazione delle copie

La scheda risultante SHALL dare accesso a ogni PDF, sequenza, manifesto e lavoro, con provenienza e comandi specifici. Le appartenenze a raccolte e workspace SHALL essere riunite senza duplicati.

#### Scenario: Due PDF con lo stesso nome
- **WHEN** le opere vengono unite e poi si ripristina una pagina estratta dal secondo PDF
- **THEN** il comando usa quel PDF e rispetta le sue esclusioni. Restano presenti entrambi i documenti, le miniature, le misure e i file già acquisiti.

### Requirement: Conferma atomica e recuperabile

Glossa SHALL applicare una volta sola le scelte confermate e aprire il risultato. Una modifica concorrente SHALL richiedere una nuova anteprima. Un impedimento temporaneo SHALL indicare il lavoro interessato e l’azione per proseguire.

#### Scenario: Errore prima della conferma definitiva nel database
- **WHEN** una scrittura intermedia fallisce
- **THEN** entrambe le opere restano integre e l’unione può essere ritentata.

#### Scenario: Risposta persa dopo il completamento
- **WHEN** lo stesso comando arriva di nuovo
- **THEN** Glossa restituisce la scheda già ottenuta, con le copie e i lavori associati anche dopo backup e ripristino.
