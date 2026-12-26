# Design

- **Un modulo per Gallica** con indirizzi, quote e misure; il resto del motore
  chiede a lui invece di riconoscere gli host da sé.
- **Nessuna traduzione dei vecchi indirizzi** durante l'uso: i dati salvati si
  convertono una volta, il codice conosce solo i nuovi.
- **Quote dentro la cortesia esistente:** la finestra è il servizio invece
  dell'host. Le immagini si fermano sotto il limite dichiarato, perché le 150
  richieste al minuto valgono per tutti i servizi insieme e il peso di una
  pagina si conosce solo all'arrivo.
- **403 e 429 distinti:** la BnF avverte che un 403 non è una quota superata.
- **Rischio:** limiti e forme delle immagini li decide la BnF e possono cambiare.
