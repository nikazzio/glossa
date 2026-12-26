---
title: Biblioteca e lettore IIIF
---

# Biblioteca e lettore IIIF

La Biblioteca contiene le fonti aggiunte al catalogo personale, i relativi
metadati e i collegamenti ai workspace. La [ricerca](./source-search) ha una voce sua
nella barra di sinistra, sotto Home. IIIF è il protocollo usato per descrivere e visualizzare molte
delle riproduzioni digitali supportate: il manifesto contiene metadati, sequenza
delle pagine e riferimenti alle immagini.

## Struttura del catalogo

| Elemento | Funzione |
| --- | --- |
| Opera | Scheda bibliografica con titolo, autore, data, lingua e identificativi |
| Digitalizzazione | Rappresentazione digitale collegata alla scheda, per esempio un manifesto IIIF o un PDF |
| Versione locale | Immagini di una digitalizzazione conservate nel deposito a una determinata risoluzione |

Il catalogo non unifica automaticamente opere sulla base del titolo. L’identità
del manifesto evita di aggiungere due volte la stessa fonte. Più versioni locali
possono appartenere alla stessa digitalizzazione, anche se prodotte tramite
riduzione delle immagini anziché scaricamento.

## Organizzazione

Ogni opera si presenta allo stesso modo nei risultati di ricerca, nel catalogo,
nella sua scheda e nello Studio di trascrizione: prima autore, anno, luogo e
tipografo, poi il titolo in corsivo, che si ferma a due righe (una nelle
intestazioni) e si legge intero al passaggio del puntatore. In fondo, in
piccolo, biblioteca, pagine e stato. I libri antichi si riconoscono da chi li
ha scritti e stampati, non da titoli che occupano mezza pagina.

La colonna di destra raccoglie gli **scaffali**, modi fissi di guardare il
catalogo: Tutte, Recenti (aggiunte o aperte negli ultimi 30 giorni), Da
scaricare (non ancora tutte sul computer), In trascrizione (con una
trascrizione non ancora verificata per intero), Non collegate a un workspace,
Archiviate. Le archiviate compaiono solo nel loro scaffale. Sotto stanno le
**raccolte** e le **viste salvate**. Ogni voce dice quante opere contiene. Il
«+» accanto al titoletto di ciascuna sezione apre il campo per il nome, nel punto
dove la voce comparirà: Invio salva, Esc o un clic altrove annullano. Una
raccolta si elimina senza toccare le opere.

Sopra l'elenco, in una riga sua, la ricerca guarda tutti i dati dell'opera — titolo, autore,
tipografo, luogo, note, identificativo — e sotto i **filtri rapidi** restringono lo
scaffale o la raccolta scelti per tipo, secolo (ricavato dal primo anno della
data), lingua, biblioteca, stato dello scaricamento e workspace. Accanto a ogni
valore c'è il numero di opere che avrebbe con gli altri filtri già applicati.
L'elenco si ordina per titolo, autore, anno, aggiunte o aperte di recente.
Una vista salvata ricorda i filtri scelti: il suo «+» si attiva solo quando
almeno un filtro è acceso, e al passaggio del puntatore dice perché. La vista
resta un filtro, e si aggiorna da sola quando entrano opere nuove.

L'elenco si vede a righe, a copertine o in **tabella**. Le copertine hanno
tutte la stessa misura: quando lo spazio manca si accorcia il titolo, e dei
collegamenti se ne vedono due; gli altri si contano («+3») e si leggono al
passaggio del puntatore. La tabella ha una
colonna per autore, titolo, anno, luogo e tipografo, biblioteca, pagine e stato
(lavoro e scaricamento); autore, titolo e anno si ordinano cliccando
l'intestazione. Con **Raggruppa** l'elenco si divide per secolo, autore,
biblioteca o raccolta, con il numero di opere accanto a ogni gruppo; le opere
senza il dato vanno in un gruppo in fondo, e un'opera in più raccolte compare
sotto ognuna. Vista e raggruppamento restano come li lasci.

Le viste a elenco e a griglia mostrano provenienza, pagine dichiarate, stato del
lavoro e collegamenti. **Dettagli** apre un riquadro a destra: i dati che fanno
riconoscere l’opera, le trascrizioni e le traduzioni che ne sono nate, da aprire
con un clic, e le copie, una riga ciascuna con pagine e spazio occupato. Nella
griglia la scheda si allarga di un posto e mantiene l’altezza delle altre; sul
bordo destro si apre a sinistra, così resta dov’era. In una
finestra a una sola colonna il riquadro sta sotto. Le risoluzioni scaricate
stanno nella scheda dell’opera, in **Copie digitali**. Un conteggio non
disponibile non equivale a zero. Le raccolte raggruppano opere senza spostarle o
duplicarle.

Un’opera può essere collegata a più workspace e raccolte. Rimuovere un
collegamento non elimina la scheda né i file. In basso a sinistra della riga
stanno i comandi per collegarla a un workspace e metterla in una raccolta; in
alto a destra, sulla prima riga, gli altri comandi come icone con il nome al
passaggio del puntatore, in tre gruppi: creare una trascrizione | scaricare,
verificare, ridurre le immagini, liberare spazio | archiviare, eliminare. Tutti
compaiono al passaggio del puntatore o quando la riga ha il fuoco. Nella
griglia a copertine e nella tabella gli stessi comandi stanno in un menu.
La riga piccola dice anche a che punto è il lavoro: in trascrizione (una
trascrizione non ancora verificata per intero), trascritta, tradotta.

### Più opere insieme

Un clic apre l'opera. Con Ctrl (⌘ sul Mac) un clic la aggiunge alla scelta o
la toglie; con Maiuscolo si scelgono tutte le opere fra l'ultima scelta e
quella cliccata, nell'ordine dell'elenco; il segno di spunta a sinistra della
riga fa lo stesso di Ctrl. Finché la scelta non è vuota, sopra l'elenco una
barra offre i comandi che valgono per tutte: raccolta (anche nuova), workspace,
scaricamento, archiviazione o ritorno in catalogo. Archiviare più opere insieme
non propone di liberare spazio, come fa per l'opera singola. Esc o la croce
svuotano la scelta, che si svuota anche cambiando scaffale o raccolta.

Una riga si trascina su una raccolta nella colonna degli scaffali: entra la riga,
oppure tutta la scelta se la riga ne fa parte.

## Scheda dell’opera

La scheda affianca il visore a un pannello con quattro sezioni:

- **Opera:** metadati bibliografici, campi aggiuntivi e riferimenti tecnici.
- **Digitalizzazioni:** copie registrate, scaricamenti e versioni locali.
- **Organizzazione:** collegamenti a workspace e raccolte.
- **Note:** annotazioni sull’opera con salvataggio automatico.

Titolo, autore, data e lingua possono essere corretti manualmente. Le correzioni
sono memorizzate separatamente dal dato originale e possono essere rimosse.
**Risincronizza con la biblioteca** acquisisce nuovamente i metadati e cancella
le correzioni manuali **solo dei campi che la biblioteca dichiara** in quella
lettura: una correzione su un campo che la biblioteca non fornisce resta,
insieme alle note e ai file scaricati.

## Dati dell'opera

La scheda mostra **tutti** i campi previsti, anche quelli che la biblioteca non
ha compilato: un campo vuoto dice che quell'informazione non è arrivata, e da lì
la puoi scrivere tu. Ogni riga si corregge con la matita e conserva il valore
originale della biblioteca, che resta consultabile e ripristinabile.

I campi essenziali — titolo, tipo di opera, autore, data, editore, lingua —
stanno sempre in vista. Il resto è raccolto in gruppi richiudibili: contenuto,
esemplare, provenienza, diritti e note. I gruppi ricordano se sono aperti, e la
scelta vale per tutta la Biblioteca.

Il tipo di opera si sceglie fra i valori previsti, perché i filtri del catalogo
si appoggiano a quelli. I campi che contengono più valori — soggetti, altri
responsabili, diritti, provenienza — si scrivono su una riga sola separandoli
con «·», come vengono mostrati.

## Lettura delle pagine

Il visore offre miniature, navigazione per numero di pagina e zoom; ricorda
la posizione di lettura. Utilizza le immagini locali quando disponibili.
In lettura online carica prima un’immagine della pagina e può richiedere
tessere di maggior dettaglio quando lo zoom lo richiede. Ingrandire una copia
locale non ne aumenta la risoluzione.

Nella barra del visore un comando apre **la pagina che stai guardando** nel
visore della biblioteca, dove la forma dell’indirizzo è verificata — oggi
Gallica e Internet Archive. Il collegamento all’opera intera sta in alto nella
scheda, accanto agli altri comandi.

L’indicatore **File locale / File online** distingue il deposito dalla lettura
remota. Il suggerimento specifica provenienza, eventuale cache e dimensioni
dell’immagine. La cache del visore non equivale a uno scaricamento permanente.

Attivando la lettura dei soli file locali, le pagine assenti mostrano un avviso
e il visore non richiede immagini alla biblioteca. L’opzione vale per l’opera
aperta e si disattiva alla chiusura.

## Conservazione e versioni

Il comando per salvare la pagina aperta conserva i byte già visualizzati.
Non richiede una nuova immagine alla risoluzione configurata: le dimensioni
effettive sono indicate nel suggerimento. Durante la lettura di una versione
scaricata parzialmente, le pagine mancanti acquisite possono completarla.

Gallica consegna le pagine intere ridotte: larghe al massimo 1500 pixel, oppure metà della scansione quando è di più. In Copie digitali, «Pagina più grande» mostra i pixel ricevuti. Ingrandendo nel visore, online, vedi il dettaglio pieno.

Lo scaricamento dell’intera digitalizzazione crea un lavoro in background.
Prima di scaricare a una risoluzione diversa si conferma la sostituzione. Le altre risoluzioni scaricate vengono eliminate dopo il successo. Le regole di dimensionamento
sono descritte in [Archiviazione e lavori](./storage-and-jobs).

## Il PDF dell'opera

Alcune biblioteche, accanto alle immagini, offrono la stessa opera come PDF. Lo
dichiarano nel loro manifesto — sulla radice o sulla sequenza, secondo la
versione dello standard — ed è da lì che Glossa lo scopre: nessun indirizzo
costruito per analogia.

Nei **risultati della ricerca** la riga chiusa scrive «PDF disponibile» solo
quando il PDF c'è. La riga aperta dichiara sempre lo stato completo —
disponibile, non disponibile, oppure non verificato quando il manifesto non si
è potuto leggere — e aggiunge le pagine dichiarate
e la misura in pixel della prima pagina, unico indizio sulla qualità della
scansione disponibile prima di scaricare. Il manifesto si legge una volta sola
per opera, solo per le righe che stanno sotto gli occhi, due letture alla volta
al massimo, e mai per un risultato che il catalogo dichiara già senza
riproduzione.

Nella scheda Copie digitali la voce PDF indica la disponibilità in biblioteca. Se hai il file sul computer, indica anche come è arrivato, quante pagine contiene e quanto occupa. Da qui puoi importare il PDF o scaricarlo, aprirlo esternamente o rimuoverlo.

Con «Visualizza» scegli tra PDF locale, immagini della biblioteca e immagini estratte. La numerazione delle immagini estratte segue il PDF. Le scansioni della biblioteca possono avere una numerazione diversa. Per i PDF molto grandi usa il lettore di sistema.

Limiti dichiarati: un PDF oltre i 256 MB non si apre nel visore integrato e va
letto con l'applicazione di sistema; di un PDF protetto da password o malformato
non si contano le pagine, e la scheda lo dichiara invece di inventare un numero.
La pagina viene disegnata a risoluzione fissa: ingrandita al massimo si vede
meno nitida delle tessere IIIF.

Ogni verifica ha una **scadenza**: se la biblioteca è occupata o non risponde,
lo stato resta «non verificato» e si può riprovare. Nessuna attesa resta appesa,
e una richiesta lenta non blocca le altre.

## Importare un PDF dal computer

Quando una biblioteca blocca le richieste automatiche ma il PDF si può scaricare
dal browser, il file si importa come **opera nuova**: icona di importazione
accanto al titolo Biblioteca, poi scelta del PDF. La finestra mostra pagine e
dimensione del file, oppure dichiara che non è un PDF leggibile; il titolo è
obbligatorio, autore, data, lingua e pagina della biblioteca sono facoltativi.

Insieme al PDF si può scegliere il **manifesto IIIF** salvato dal browser. I
dati letti dal manifesto valgono come dati della biblioteca; i campi scritti o
cambiati a mano sono correzioni, come nella scheda. Il manifesto si può caricare
anche dopo dalla scheda dell'opera: riempie i dati della biblioteca senza
toccare le correzioni. Le etichette delle pagine del manifesto (per esempio
«f. 1r») si usano solo se il manifesto conta tante pagine quante il PDF.

Il limite per estrarre le pagine è di 512 MB. Puoi associare anche un manifesto con immagini JPEG dirette. Se il numero di pagine coincide, le etichette compaiono anche sulle immagini già estratte.

Il catalogo indica quando il PDF è sul computer e conta separatamente le immagini estratte. In una trascrizione iniziata sul PDF, la lettura automatica usa l’immagine estratta della pagina aperta. Se togli il PDF dopo averne estratto le pagine, scegli lo stesso file per recuperarle. Glossa ne controlla l’impronta per conservare i collegamenti della trascrizione.

**Estrai le pagine** disegna ogni pagina del PDF come immagine JPEG alla
risoluzione della scansione originale. È un lavoro in coda, con avanzamento,
pausa e annullamento; rilanciato dopo un'interruzione riparte dalla prima pagina
mancante, e una pagina che non si riesce a disegnare viene elencata senza fermare
le altre. La finestra di importazione lo avvia subito, se la scelta resta
accesa; altrimenti si avvia dalla sezione «Immagini estratte dal PDF» nella scheda.

A estrazione completata l'opera ha una copia a immagini che si comporta come una
copia scaricata: visore, miniature, riduzione e lettura automatica. La
numerazione coincide con quella del PDF. Il PDF resta sul computer finché non
lo si toglie.

Nella scheda dell’opera puoi richiudere le sezioni con la freccia accanto al titolo. Dentro ogni copia, «Dati tecnici» raccoglie gli indirizzi e il manifesto. I collegamenti comuni sono in fondo a «Copie digitali». «Immagini della biblioteca» si attiva quando l’opera ha una sequenza online registrata. Un manifesto importato insieme al PDF fornisce i metadati dell’opera. Il PDF richiede il file sul computer. Per le immagini estratte servono il manifesto locale e almeno una pagina. Per le immagini della biblioteca basta la registrazione della sequenza online. Il visore usa le pagine locali disponibili e può richiedere quelle mancanti alla biblioteca se la lettura online è consentita.

Glossa apre le immagini quando disponibili. I pulsanti «Visualizza» indicano le copie leggibili. «Immagini estratte dal PDF» mostra lo stato e il numero di pagine elaborate, anche a sezione chiusa durante il lavoro. A estrazione completa il pulsante resta visibile e disabilitato. Con «Visualizza» scegli cosa leggere dalla scheda Copie digitali o, mentre usi un’altra scheda, dall’intestazione. Quando leggi il PDF, la scheda mostra la pagina aperta e la sua immagine estratta, se presente. La risoluzione di download riguarda le immagini della biblioteca. Il recupero dal PDF rispetta le pagine escluse a mano, che puoi ripristinare singolarmente.

Un PDF si può importare anche in un'opera già presente che non ne ha uno sul
computer, dalla riga del PDF della sua scheda.

Limiti dichiarati: le copie importate non fanno richieste di rete, quindi una
pagina non estratta resta mancante e la lettura automatica si ferma con un
messaggio, senza costi. Un PDF protetto da password, malformato o oltre i
512 MB non si importa. Le pagine di servizio che alcune biblioteche aggiungono
all'inizio del PDF non vengono saltate.

## Archiviazione ed eliminazione

| Azione | Effetto |
| --- | --- |
| Archivia | Nasconde l’opera dal catalogo attivo e conserva i file; l’eventuale liberazione dello spazio richiede una scelta separata |
| Libera spazio | Elimina le immagini scaricate, conservando scheda, manifesto e miniature |
| Elimina una versione locale | Rimuove solo i file della versione selezionata |
| Elimina l’opera | Rimuove scheda, collegamenti, i file di **tutte** le copie — immagini e documento — e la relativa cache. Se una traduzione è stata creata da quell’opera, va eliminata prima: Glossa ne mostra il nome |

L’eliminazione non prevede un cestino. Le operazioni distruttive sui file
richiedono che i lavori che possono modificarli siano conclusi o annullati;
la sola pausa non è sufficiente.

## Limiti

L’importazione del testo di un PDF in un progetto di traduzione resta una
funzione distinta: dal documento conservato nella Biblioteca non si avvia
ancora una trascrizione. La gestione avanzata delle singole pagine e la
selezione multipla sono ancora incomplete.
Le restrizioni di scaricamento dichiarate dalle istituzioni non sono applicate
automaticamente: consulta le condizioni della fonte.

Nella scheda, sotto **Copie digitali**, la sezione richiudibile «Dati tecnici»
raccoglie tutti gli indirizzi di quella copia — manifest IIIF, pagina
dell’opera, scheda di catalogo, pagina aperta nel visore della biblioteca,
immagine di quella pagina, sito della biblioteca — ognuno riconoscibile dal suo
segno, copiabile e apribile nel browser. Gli indirizzi lunghi si leggono per
esteso al passaggio del mouse.

Da lì si chiede anche il manifest della biblioteca: non viene riversato com’è —
per quello c’è il suo indirizzo — ma letto e mostrato come dichiarazione
sull’opera, con numero di pagine, descrizione, voci del catalogo e diritti.

## Confronta e unisci

Seleziona due opere in elenco, in griglia o in tabella e scegli **Confronta e unisci**. La finestra affianca i dati e mostra dove Glossa ha letto ciascuna prova. Una segnatura mancante resta un dato da completare. Un identificativo di scansione comune indica la stessa digitalizzazione dichiarata. Due PDF possono comunque avere pagine di servizio o numerazioni diverse.

Scegli la scheda di base e il valore da mostrare per ciascun conflitto. Le correzioni manuali prevalgono sui dati della biblioteca. Due correzioni diverse richiedono una scelta. **Tieni entrambe** chiude il confronto. **Conferma unione** riunisce i collegamenti a raccolte e workspace e apre il risultato. Anche con differenze rilevanti la decisione spetta a te. Se un lavoro usa le copie, attendine la fine o annullalo in Lavori e riprova.

In **Copie** ritrovi i documenti distinti, le pagine già scaricate o estratte e le trascrizioni, con le loro note. Le schede precedenti restano consultabili. In tabella clicca un’intestazione per ordinare e clicca di nuovo per invertire la direzione. La freccia indica l’ordine, i dati mancanti restano ultimi e le pagine si riferiscono alla copia principale.

Quando apri **Copie**, Glossa cerca il PDF di ogni manifesto che ancora non ne ha uno registrato. Puoi ripetere la ricerca con **Verifica disponibilità del PDF**. Nei **Dettagli** del catalogo, le copie dello stesso tipo hanno numeri distinti e, quando disponibili, etichetta e provenienza.
