# Changelog

## [2.0.0](https://github.com/nikazzio/glossa/compare/glossa-v1.3.0...glossa-v2.0.0) (2026-12-27)


### ⚠ BREAKING CHANGES

* **memory:** beta baseline requires explicit test database recreation. Model-less vectors and old corpus backup shapes are unsupported. Existing local databases were not modified.
* **backup:** add private recovery archives
* **backup:** backups from earlier formats are refused.\n\nPassword and recovery code unlock the same archive key.

### ✨ Features

* add IIIF dashboard discovery ([#394](https://github.com/nikazzio/glossa/issues/394)) ([846c544](https://github.com/nikazzio/glossa/commit/846c544416be8a1f7a8cfafeac12fed64faa6f8f))
* apre la Libreria anche dalla Dashboard ([#213](https://github.com/nikazzio/glossa/issues/213) passo 1) ([#389](https://github.com/nikazzio/glossa/issues/389)) ([6f8bf8b](https://github.com/nikazzio/glossa/commit/6f8bf8bf25f8b7fb53919396155fd648269e5d58))
* **backup:** add page migration and recovery copy ([587f98a](https://github.com/nikazzio/glossa/commit/587f98a723893191c65da8cfce116610c7644272))
* **backup:** add private archive formats ([2a87871](https://github.com/nikazzio/glossa/commit/2a87871aa82679dd2fa633ad9e9bba3a7c2ae913))
* **backup:** add private recovery archives ([249a089](https://github.com/nikazzio/glossa/commit/249a0892f9f2eb05d9a91301778869835faecd86))
* **backup:** il backup è del programma intero, e sta dove si cerca ([#345](https://github.com/nikazzio/glossa/issues/345), [#407](https://github.com/nikazzio/glossa/issues/407)) ([84bf6eb](https://github.com/nikazzio/glossa/commit/84bf6eb191fd6f9b8357041b515eb133940bd161))
* **backup:** il backup porta con sé tutto ciò che non si riscarica ([#345](https://github.com/nikazzio/glossa/issues/345), [#407](https://github.com/nikazzio/glossa/issues/407)) ([781604d](https://github.com/nikazzio/glossa/commit/781604dc5b5ab834ea4eb1d26717375d864bb58a))
* **backup:** il salvataggio porta anche annotazioni, servizi, registro ed export ([146ada3](https://github.com/nikazzio/glossa/commit/146ada3c41f0d3ac9bd02328fbb613dc29230527))
* **backup:** riservatezza e recupero ([d9748e0](https://github.com/nikazzio/glossa/commit/d9748e03cbe3ed9d2a5f9ea8ad1ff9863158b6a2))
* **cache:** le copertine si vedono, e chi guarda aspetta il suo turno ([#442](https://github.com/nikazzio/glossa/issues/442)) ([ddc5fbd](https://github.com/nikazzio/glossa/commit/ddc5fbd63a4647623e4a8fe79b63c5178811bdf9))
* cambio fonte immagini/PDF nello Studio di trascrizione ([d97945f](https://github.com/nikazzio/glossa/commit/d97945f6ae9af0d83a7f872f8522bce5410ff3fb))
* **console:** live system log with colored data ([94c5a50](https://github.com/nikazzio/glossa/commit/94c5a5081f25240540647cf43efd7f5b787b8ae8))
* **cost:** one cost panel with per-stage tables ([672d6c8](https://github.com/nikazzio/glossa/commit/672d6c8dd440583c3ac8d1221fe59af919cb44fc))
* **dashboard:** le tre viste nella barra a sinistra e la ricerca che parte da una riga ([ad9c91c](https://github.com/nikazzio/glossa/commit/ad9c91c4af587fad31c9c8766f518d6cd7f29872))
* **dashboard:** statistics view, work forecasts and readable job list ([6f89e24](https://github.com/nikazzio/glossa/commit/6f89e24acf2ca33948e748eb85a954cfa5cf6b93))
* dati/salvataggio e Studio di trascrizione ([#219](https://github.com/nikazzio/glossa/issues/219), [#388](https://github.com/nikazzio/glossa/issues/388)) ([a415450](https://github.com/nikazzio/glossa/commit/a415450e12b76456b1e14a87b54ef3bcdfe8d853))
* **download:** il disco è la verità, e la misura si calcola ([2f4aa52](https://github.com/nikazzio/glossa/commit/2f4aa5283d179a665be0fd13101adc4b91778305))
* **download:** il disco è la verità, e la misura si calcola ([7f6c936](https://github.com/nikazzio/glossa/commit/7f6c9360eb2ce90fcd8a55480039842c88d751fe))
* **download:** lo scaricamento vero delle fonti ([#218](https://github.com/nikazzio/glossa/issues/218)) ([#419](https://github.com/nikazzio/glossa/issues/419)) ([036e197](https://github.com/nikazzio/glossa/commit/036e1973a20ca9231f8cc5fafb62d785eecc9e80))
* home with search, standalone search and statistics in analysis ([e29f45a](https://github.com/nikazzio/glossa/commit/e29f45a706e4b31b4d13b833a414b426effe16f2))
* home with search, standalone search and statistics in analysis ([5fc74f2](https://github.com/nikazzio/glossa/commit/5fc74f219d002774fb0315dc941c02a3ca0cf0e4))
* identità preset workspace ([#392](https://github.com/nikazzio/glossa/issues/392)) ([e87d6ed](https://github.com/nikazzio/glossa/commit/e87d6eda8aa9787a225a329ee59b7a0c2f7d2c70))
* **images:** le miniature si ricavano dalla carta, non si scaricano ([#218](https://github.com/nikazzio/glossa/issues/218)) ([#423](https://github.com/nikazzio/glossa/issues/423)) ([66211b7](https://github.com/nikazzio/glossa/commit/66211b7f3e2392fb0f2b91f48346f72873fd47f3))
* **jobs:** barra di stato, console log e pannello lavori — elenco completo, filtri e riordino della Panoramica ([880d845](https://github.com/nikazzio/glossa/commit/880d845d32e09fb6c5f808e75dd3a5c6b8b4afe2))
* **jobs:** elenco completo in colonna, filtri a icone e riordino della Panoramica ([fd3c9ff](https://github.com/nikazzio/glossa/commit/fd3c9ffaf160d6baaec16934d83f1108b15f3017))
* **jobs:** il ripristino non perde le pagine, e fermo si dice per quello che è ([444e8f3](https://github.com/nikazzio/glossa/commit/444e8f3876d4231856189a33830d4845439d8d86))
* **jobs:** la coda si vede e si comanda ([#218](https://github.com/nikazzio/glossa/issues/218), [#413](https://github.com/nikazzio/glossa/issues/413)) ([#417](https://github.com/nikazzio/glossa/issues/417)) ([d53cba3](https://github.com/nikazzio/glossa/commit/d53cba352eec4c2895b1a73f8235c521c695087c))
* **jobs:** orchestratore dei lavori in background ([#218](https://github.com/nikazzio/glossa/issues/218)) ([c1e5175](https://github.com/nikazzio/glossa/commit/c1e5175eaf9a13d25f35a5efadb25a4002e42e50))
* **jobs:** System log, rinomina dei pannelli e storico completo dei jobs ([#413](https://github.com/nikazzio/glossa/issues/413)) ([7b0e2b0](https://github.com/nikazzio/glossa/commit/7b0e2b06677496d41db9190b09721b952bef5b2c))
* **languages:** work languages with ISO/Glottolog codes, memory circles ([9e84716](https://github.com/nikazzio/glossa/commit/9e847167dbb852d309612221016a4b58ceeb5c9b)), closes [#489](https://github.com/nikazzio/glossa/issues/489)
* **library:** agire sulla singola pagina — prenderla al massimo, riportarla, toglierla ([1dfb357](https://github.com/nikazzio/glossa/commit/1dfb357b2cbf1db2f8e70fa98be3496d504f194a))
* **library:** animate the cover grid and open edge cards to the left ([13fd40f](https://github.com/nikazzio/glossa/commit/13fd40f2013b8306f87dea7c6f679e7fbfe3dea9))
* **library:** archiviare un'opera senza perderla ([99212fa](https://github.com/nikazzio/glossa/commit/99212fae86c2083edf7f2aa47dcfd74153434c2a))
* **library:** archiviare un'opera senza perderla ([2f7bc1e](https://github.com/nikazzio/glossa/commit/2f7bc1eaa948d83d2104757f0ad41c67b6a34897))
* **library:** biblioteche scozzesi e uscita verso il sito di ogni biblioteca ([2e18c61](https://github.com/nikazzio/glossa/commit/2e18c613b03846af8f2d72699b9f2eb4db236fe4))
* **library:** biblioteche scozzesi e uscita verso il sito di ogni biblioteca ([0bb7fb4](https://github.com/nikazzio/glossa/commit/0bb7fb47b9cebbc1cf2f6ba79e3f58936945621e))
* **library:** Cambridge e Monaco tornano a cercare ([ae95a96](https://github.com/nikazzio/glossa/commit/ae95a9649a87d5d4c19911253c1b91be23dbdcd9))
* **library:** catalogo con copertine, disponibilità, scaricamento e rimozione ([#420](https://github.com/nikazzio/glossa/issues/420)) ([61b8155](https://github.com/nikazzio/glossa/commit/61b8155f16c40455f4462baeab9ce0cf93eac6e7))
* **library:** choose several works, commands on hover ([7356101](https://github.com/nikazzio/glossa/commit/7356101f392229e20c606e8993c97107c4a5eb0f)), closes [#485](https://github.com/nikazzio/glossa/issues/485)
* **library:** comando "risincronizza con la biblioteca" in tab Info ([5835784](https://github.com/nikazzio/glossa/commit/5835784e776e5a23bde85340e00a14fee99f98a2))
* **library:** compare and merge catalog records ([f90f4a9](https://github.com/nikazzio/glossa/commit/f90f4a96965fadadab292d8fe02e26c372def50a))
* **library:** confronta e unisci due opere ([ec5b79e](https://github.com/nikazzio/glossa/commit/ec5b79e4923202f67e8cdef2804c419ba62649b3))
* **library:** correggere a mano i dati di un'opera ([b83a121](https://github.com/nikazzio/glossa/commit/b83a121bfe51412d49344e94effd75103bae974a))
* **library:** correggere a mano i dati di un'opera, senza perdere l'originale ([9cd3a24](https://github.com/nikazzio/glossa/commit/9cd3a24f54ae5ea7bdde940de5e72705f8243212))
* **library:** dal visore si apre anche la pagina che si sta guardando ([bd21939](https://github.com/nikazzio/glossa/commit/bd21939e2b3c78e5840c340051a1d47607f8f307))
* **library:** Europeana, Wellcome e tre biblioteche ad apertura diretta ([dda8ab5](https://github.com/nikazzio/glossa/commit/dda8ab57904b724d46b2ec2e8c49f1ddb9f866b6))
* **library:** explain copy availability in the inspector ([c78b91b](https://github.com/nikazzio/glossa/commit/c78b91b42ec5b84b183586df4d95566e68a6ad50))
* **library:** Fase B chiusa — la Biblioteca dice il vero, e mostra i numeri ([7dadf44](https://github.com/nikazzio/glossa/commit/7dadf442957fa3de0b4df8251ab853bb9659be40))
* **library:** fixed-template item card, single-page actions, and the library's PDF ([a010002](https://github.com/nikazzio/glossa/commit/a0100024e22942fe910569d56457f8d5d5847ae1))
* **library:** Fonte sempre visibile, motore legge di più dal manifesto, tab Note ([b5b9548](https://github.com/nikazzio/glossa/commit/b5b95480df8a4e78d5b56ef95e1aed9566aebabd))
* **library:** i risultati dicono se il libro si apre davvero ([8c7c354](https://github.com/nikazzio/glossa/commit/8c7c354a8dc89dd98321961cd7d5185dc57e614f))
* **library:** i risultati dicono se il libro si apre davvero ([9f6aaa1](https://github.com/nikazzio/glossa/commit/9f6aaa1fb393c3e3ab2848bcf31ed756795479d6))
* **library:** identità pagina logica + ricerca/filtri catalogo ([9516187](https://github.com/nikazzio/glossa/commit/9516187b57cd082c19f2492fb152ac481a1808a1))
* **library:** il collegamento di una scheda Europeana apre l'opera ([fb80651](https://github.com/nikazzio/glossa/commit/fb8065114c3cc99a1e103d27093a21ae46036f36))
* **library:** il documento della biblioteca si scarica, si dichiara e si legge ([f0c2cde](https://github.com/nikazzio/glossa/commit/f0c2cde12f97f05182057436896e8df225c8c506))
* **library:** il documento della biblioteca si scarica, si dichiara e si legge ([6dcaf9f](https://github.com/nikazzio/glossa/commit/6dcaf9f6c5354c42438c2e8aa36c355a5163a01c)), closes [#462](https://github.com/nikazzio/glossa/issues/462)
* **library:** il documento della biblioteca si trova, prima di scaricarlo ([162ab57](https://github.com/nikazzio/glossa/commit/162ab577b378b4a69c15ca2a1cac7dd06961e001)), closes [#462](https://github.com/nikazzio/glossa/issues/462)
* **library:** il visore dice da dove arriva la pagina, e i buchi si riempiono da soli ([26e633d](https://github.com/nikazzio/glossa/commit/26e633da75c1d5761793977f15ae4cbd7994f202))
* **library:** import local PDFs and extract page images ([d666916](https://github.com/nikazzio/glossa/commit/d6669168294161b29a071f05a08806dbfb6c8a46))
* **library:** import local PDFs and extract page images ([62a68d8](https://github.com/nikazzio/glossa/commit/62a68d89781dbd5fbb989d4d12c0cad203045f56))
* **library:** impostazioni in tre linguette, versioni locali leggibili, comandi del visore a destra ([364cecc](https://github.com/nikazzio/glossa/commit/364cecc1528580280c2a438f28413d8acd04f53c))
* **library:** indirizzi della copia raccolti nei dati tecnici, e pagina aperta sul sito della biblioteca ([2420639](https://github.com/nikazzio/glossa/commit/2420639e625097d878584eae9bc8313a236ba9eb))
* **library:** la ricerca conserva quello che la biblioteca risponde, e Internet Archive si apre ([e1c5e44](https://github.com/nikazzio/glossa/commit/e1c5e44c9b7330b8f814c30bdf066d054c8e4474))
* **library:** la ricerca dice quali fonti non hanno risposto e quante copie ha trovato ([094b5b3](https://github.com/nikazzio/glossa/commit/094b5b38552d33b19fbe29bcad413fc4d45dcff8))
* **library:** la scheda dell'opera diventa una pagina raggiungibile ([fede1fa](https://github.com/nikazzio/glossa/commit/fede1fafe46ec9c1db9ab109934de580e3dda20c))
* **library:** la scheda dell'opera diventa una pagina raggiungibile ([4c3d101](https://github.com/nikazzio/glossa/commit/4c3d1011691975dfa092d0bde9c8a1105af6bf71))
* **library:** la segnatura nella riga dei risultati ([0e7c6fc](https://github.com/nikazzio/glossa/commit/0e7c6fc9262ad48b9f063af2f3ed7c6015b9a8d9))
* **library:** le biblioteche dichiarano quello che sanno fare ([df54c08](https://github.com/nikazzio/glossa/commit/df54c081182c5145aec566f9ada1188f90ef6dd1))
* **library:** le fonti dicono che tipo sono, e si sceglie da dove partire ([9b7eeb4](https://github.com/nikazzio/glossa/commit/9b7eeb4b9ee0bc394b1f8cb83a9a68da726bfb42))
* **library:** motore/database generici su tutti i campi anagrafici ([a367438](https://github.com/nikazzio/glossa/commit/a367438b9b6e383fbfe39ea6794323d6b37a5121))
* **library:** move Gallica / BnF to the official gateway ([96a0eaa](https://github.com/nikazzio/glossa/commit/96a0eaaedbe0cc77296d550c581dbb7bb19e02d3))
* **library:** move Gallica / BnF to the official openapi.bnf.fr gateway ([6cbd438](https://github.com/nikazzio/glossa/commit/6cbd4389ce53944dc4c20ed3e3b43a8404214788))
* **library:** ogni fonte fa quello che dichiara, più Europeana e Wellcome ([ce54c19](https://github.com/nikazzio/glossa/commit/ce54c19b1e8ded4460f140df82c84ec7a43f0b9a))
* **library:** ordinamento del catalogo e filtro per workspace ([b0149d7](https://github.com/nikazzio/glossa/commit/b0149d723114a3925785ba21635292c51dff6e92))
* **library:** pannello di rete strutturato e ripiego a pagina intera ([0995f2c](https://github.com/nikazzio/glossa/commit/0995f2cfa8586d86b9c505c2074075056c34d413))
* **library:** profili di rete, registrazione del lavoro e rifiniture del deposito ([#421](https://github.com/nikazzio/glossa/issues/421), [#422](https://github.com/nikazzio/glossa/issues/422), [#378](https://github.com/nikazzio/glossa/issues/378)) ([bdb6154](https://github.com/nikazzio/glossa/commit/bdb61546d477c6c89e548bafd48434f943aea020))
* **library:** provenienza della pagina e buchi che si riempiono da soli (Fase A) ([da44391](https://github.com/nikazzio/glossa/commit/da443919b276803c905be4b9253320c906ca676f))
* **library:** quello che è sul computer si usa, e basta ([ef9ac58](https://github.com/nikazzio/glossa/commit/ef9ac58b4a472412e5a856f8a672450022dfae2d))
* **library:** redesign riga catalogo e barra di ricerca ([199a9ee](https://github.com/nikazzio/glossa/commit/199a9eecd914569cf03f0fb32d28faa7edb69ed5))
* **library:** registra l'identità della pagina logica letta dal manifesto ([2639fa3](https://github.com/nikazzio/glossa/commit/2639fa3804a69633a369d91193fd24c93635cfbd))
* **library:** ricerca e filtri nel catalogo della Biblioteca ([48be8a8](https://github.com/nikazzio/glossa/commit/48be8a87490ffcc55b1916f59dccae774174213e))
* **library:** ricerca Gallica su tutto il catalogo, metadati completi, Vaticana con sessione vera ([83b2724](https://github.com/nikazzio/glossa/commit/83b27241f68950b9c1c9bf2327929746fbfe89da))
* **library:** ricerca in sola vista elenco, arricchita e più chiara ([93471d6](https://github.com/nikazzio/glossa/commit/93471d6e68859a0158cabc7fbf65127a0ea311c2))
* **library:** ricerca su più fonti, Dashboard a tre viste e guida riscritta ([aa71358](https://github.com/nikazzio/glossa/commit/aa713582eb03e2f98c4b4de8d4db24363c434052))
* **library:** ricerca vera per Vaticana, Gallica ed e-codices ([93ecedd](https://github.com/nikazzio/glossa/commit/93ecedda7b55f6d2c3b47ceb29c02f3298b9e449))
* **library:** ricerca vera per Vaticana, Gallica ed e-codices ([5a28b8c](https://github.com/nikazzio/glossa/commit/5a28b8c7c4decf9a632883de1b212f35db3eb1b4))
* **library:** ricerca, scheda opera e visore delle pagine (Blocco 1) ([c87390c](https://github.com/nikazzio/glossa/commit/c87390c4c96a205c7a55d787586589434fc4bed6))
* **library:** ricerche più leggere, Dashboard riordinata, Biblioteca che sta nello schermo ([a2f75fa](https://github.com/nikazzio/glossa/commit/a2f75fabd243a67603f85a33eeb6fb8949abd589))
* **library:** riorganizza la tab Copie digitali ([d7217e6](https://github.com/nikazzio/glossa/commit/d7217e691d3b8d069084b986b30f5554e8ae943a))
* **library:** scheda dell'opera a template fisso, tutti i campi visibili e correggibili ([86a70dd](https://github.com/nikazzio/glossa/commit/86a70dded8ab9d7a01ed69fc02216787fe1b51be)), closes [#474](https://github.com/nikazzio/glossa/issues/474)
* **library:** scheda opera a due colonne, tutte le informazioni, menu comandi ([679ee01](https://github.com/nikazzio/glossa/commit/679ee01f45deed86274120646d70e98f8a886d88))
* **library:** sei biblioteche portate da Scriptoria ([e908da5](https://github.com/nikazzio/glossa/commit/e908da5cbb1f5b1e2bafb092f6a448225fde0add))
* **library:** separate derived image copies ([904c541](https://github.com/nikazzio/glossa/commit/904c541284fed5bb98470acae24af6fd850baad9))
* **library:** shelves on the left, quick filters with counts ([394fc82](https://github.com/nikazzio/glossa/commit/394fc82e353583b5a82bbcc82034ec8e34618ca2))
* **library:** shelves on the right, commands on the first line ([d45f9d7](https://github.com/nikazzio/glossa/commit/d45f9d7994542b92eefd6e7fad001c35928490c5))
* **library:** table view and grouping ([e2b5fc0](https://github.com/nikazzio/glossa/commit/e2b5fc0c80ea15c141aa0e3ba41d326898aa8c66)), closes [#485](https://github.com/nikazzio/glossa/issues/485)
* **library:** una biblioteca che non cerca lo dice ([f556208](https://github.com/nikazzio/glossa/commit/f556208321e1121259d22a48e60a2cfb3f0fdcaf))
* **library:** una copia per opera, un file per pagina, ricompressione sul posto ([165af51](https://github.com/nikazzio/glossa/commit/165af5145e1dd1cf8b45ab3c37d1704bdd50a61c))
* **library:** unifica la tab Copie digitali sulla scala delle risoluzioni ([2f75543](https://github.com/nikazzio/glossa/commit/2f75543f165914dfdb4996b899e65b84d77b4917))
* **library:** vince la pagina migliore che hai, e il catalogo dice i numeri ([609d5b2](https://github.com/nikazzio/glossa/commit/609d5b2aacae64290d6780210e9bc9aeef1002af))
* **library:** visore delle pagine, e prima quello che è sul computer ([d4209b3](https://github.com/nikazzio/glossa/commit/d4209b32c15e4e7b00bdf2ced2c6d89e272e559c))
* **library:** visore IIIF pagina singola con OpenSeadragon ([4b67f02](https://github.com/nikazzio/glossa/commit/4b67f02a992d42e0b08b4eac1d188909287ce1e0))
* **library:** viste salvate e collezioni di opere ([de975ec](https://github.com/nikazzio/glossa/commit/de975eca6ce7d8f955f1e221ca796e5cb37ced9e))
* **library:** viste salvate, collezioni, ordinamento e filtro workspace ([e6b4eb1](https://github.com/nikazzio/glossa/commit/e6b4eb1a764bafc3e5c2b34271e5431ef049cb34))
* **llm:** introduce schemars JSON schema generation, Ollama constrained decoding, and backend retry loop ([#402](https://github.com/nikazzio/glossa/issues/402)) ([05d9023](https://github.com/nikazzio/glossa/commit/05d9023cb1a47accb39b456b4f9713bfed70fa18))
* **memory:** add revisioned text embeddings ([e4b6c3c](https://github.com/nikazzio/glossa/commit/e4b6c3c6dbf11faee831fc7e0831e15bc6143d0a))
* **memory:** chunk memory tab on shared rows, add-only saving, search scope ([81c25fe](https://github.com/nikazzio/glossa/commit/81c25fe06aa6273446a87c9e1ee93982bc3bfd81))
* **models:** sync Anthropic, Gemini and DeepSeek models and send their own parameters ([8fbd480](https://github.com/nikazzio/glossa/commit/8fbd480ecfb481861d82f5b1ca26d1a3129b407a))
* **models:** sync Anthropic, Gemini and DeepSeek models and send their own parameters ([6fd2315](https://github.com/nikazzio/glossa/commit/6fd23159cd34d60a8299cee507a1c8f1924784ae))
* **models:** sync the OpenAI model list and set reasoning and temperature per call ([8144228](https://github.com/nikazzio/glossa/commit/814422861f41410ea1a09310cc3e979daa00b4a8))
* **models:** sync the OpenAI model list and set reasoning and temperature per call ([812bff3](https://github.com/nikazzio/glossa/commit/812bff31524a917a4ad73753242435ed1645fecc))
* **ocr:** add OCR/HTR to Transcription Studio ([7e73b59](https://github.com/nikazzio/glossa/commit/7e73b598142484be278f5279c265c9fb6b798221))
* **ocr:** lettura automatica delle pagine di trascrizione ([#220](https://github.com/nikazzio/glossa/issues/220)) ([8af8673](https://github.com/nikazzio/glossa/commit/8af8673011c3e64de2de3468ca0a1f276879fdfa))
* **ocr:** send only the document prompt, cached, with cache-aware costs ([bad5f51](https://github.com/nikazzio/glossa/commit/bad5f516770f91d4f9a52346d1270e083b2aaf79))
* **ocr:** solo il prompt del documento, in cache, con costi che contano la cache ([067132f](https://github.com/nikazzio/glossa/commit/067132f2d13333cc92eed64b9c3a04e93fa02c02))
* **optimize:** ridurre le immagini già scaricate per liberare spazio ([bd7872e](https://github.com/nikazzio/glossa/commit/bd7872ed1f0b566abaaa4f9ec463e7075881ce83))
* **optimize:** ridurre le immagini già scaricate per liberare spazio ([0847f67](https://github.com/nikazzio/glossa/commit/0847f678a34d8b6c1c529ecd8adbe3fdfb9aacd9))
* **pipeline:** consolidate briefs and controls ([eb4f1bb](https://github.com/nikazzio/glossa/commit/eb4f1bbfc3375d6defe90c8902681d33e9f8f5b5)), closes [#489](https://github.com/nikazzio/glossa/issues/489)
* **pipeline:** consolidate work brief and controls ([759f1a3](https://github.com/nikazzio/glossa/commit/759f1a3025c7a9d11cd9fdb20336c5fb87cdeea3))
* **pipeline:** editable system prompts per pipeline ([dd727fa](https://github.com/nikazzio/glossa/commit/dd727faa331ecc431b96edf9703748ebbfdd7d00)), closes [#489](https://github.com/nikazzio/glossa/issues/489)
* **pipeline:** required translation context, prompt source labels, chunk review previews ([a4cdf17](https://github.com/nikazzio/glossa/commit/a4cdf17f9519bc5f9a49d08aca8240bce0b0a0f8)), closes [#489](https://github.com/nikazzio/glossa/issues/489)
* **pipeline:** single prompt preview built from named parts ([a5439d7](https://github.com/nikazzio/glossa/commit/a5439d73bd44d859eabb721a9b849c93f2be345d)), closes [#489](https://github.com/nikazzio/glossa/issues/489)
* **pipeline:** switch optional prompt parts per phase ([5cfc086](https://github.com/nikazzio/glossa/commit/5cfc086da62f452f60d0628a5d73b148eea753f6)), closes [#489](https://github.com/nikazzio/glossa/issues/489)
* **provenance:** ogni chiamata a un modello lascia un fatto ([#378](https://github.com/nikazzio/glossa/issues/378), D29) ([3d493f4](https://github.com/nikazzio/glossa/commit/3d493f4185ff2b992b7a29580d44f3ec66ea0af1))
* registry provider IIIF ([#393](https://github.com/nikazzio/glossa/issues/393)) ([2004543](https://github.com/nikazzio/glossa/commit/200454306d58df385b1cb7ae423503c41bf0ae26))
* schema dati 2.0 e ownership schema a Rust ([#211](https://github.com/nikazzio/glossa/issues/211)) ([#385](https://github.com/nikazzio/glossa/issues/385)) ([557c469](https://github.com/nikazzio/glossa/commit/557c469a9454dee980763c0403bb9c5aba3c58c9))
* search and library usability redesign ([#485](https://github.com/nikazzio/glossa/issues/485) J, K) ([71285a1](https://github.com/nikazzio/glossa/commit/71285a11e752989aa0021cbf332fb07d445b7025))
* **search:** criteria first, loading more stays visible ([28bf9d1](https://github.com/nikazzio/glossa/commit/28bf9d196ec473f9022656c356c51e412cc17e52))
* **search:** highlight matched words, exact phrase, auto-continue empty pages ([807dc56](https://github.com/nikazzio/glossa/commit/807dc560401b0dac07ca043a499b4fa582d47f3e))
* **search:** meno scritte, più segni, e una riga per fonte che si apre ([5ed9a1d](https://github.com/nikazzio/glossa/commit/5ed9a1d933bdb46d4bfb0732a16ad1d2bc7cadfc))
* **search:** one search screen with direct opening ([1ee74e7](https://github.com/nikazzio/glossa/commit/1ee74e76c4fee1342c0bee04290687f4f9e86169)), closes [#485](https://github.com/nikazzio/glossa/issues/485)
* **search:** say where the words were found ([007508f](https://github.com/nikazzio/glossa/commit/007508fd2b3838f4d02913a3b8e8503cf125c1e3))
* **search:** send criteria to libraries that search by field ([d0c521a](https://github.com/nikazzio/glossa/commit/d0c521a66574ae1d85f5d398598dc95ba7be9663))
* **security:** finestra di scelta file aperta dal backend, import senza vincoli di cartella ([#405](https://github.com/nikazzio/glossa/issues/405)) ([55cd267](https://github.com/nikazzio/glossa/commit/55cd267c72aa53e737e3c34918ea4c955fb0bf58))
* **settings:** cartella del deposito e limiti dei lavori ([#217](https://github.com/nikazzio/glossa/issues/217), [#218](https://github.com/nikazzio/glossa/issues/218)) ([#418](https://github.com/nikazzio/glossa/issues/418)) ([69ecf23](https://github.com/nikazzio/glossa/commit/69ecf23cbcdc659a8bde2d5c4a15effb75da33d4))
* **settings:** rework general settings and add language list update ([d29076f](https://github.com/nikazzio/glossa/commit/d29076ff0c4fc6dd2e9d40c55ea76afcfbda08e8))
* shell 2.0, posizione tipizzata + tre aree globali ([#210](https://github.com/nikazzio/glossa/issues/210) parziale) ([#387](https://github.com/nikazzio/glossa/issues/387)) ([cc10fbf](https://github.com/nikazzio/glossa/commit/cc10fbfcb17f960c09084509efa36b848071a149))
* **shell:** general menu in the left bar, calmer navigation ([181d1e2](https://github.com/nikazzio/glossa/commit/181d1e225a48f5b8c82bc75da8506c9febeea8ae))
* **studio:** unify studios and text memory ([77c2169](https://github.com/nikazzio/glossa/commit/77c216935ab02fe30bde02dc7acff53017b72aed))
* **transcription:** cambio fonte immagini/PDF nello Studio ([e6c722e](https://github.com/nikazzio/glossa/commit/e6c722efb69a6a4b029e8d117a77c5b3d8b3325b))
* **transcription:** dati/salvataggio e Studio di trascrizione ([#219](https://github.com/nikazzio/glossa/issues/219), [#388](https://github.com/nikazzio/glossa/issues/388)) ([2c478c7](https://github.com/nikazzio/glossa/commit/2c478c7f9ec77933ab685ecdb5b418bb1d99fe1b))
* **transcription:** intestazione mostra l'opera, non il titolo della trascrizione ([0ed4fc7](https://github.com/nikazzio/glossa/commit/0ed4fc729f0f69f537d40613fb5d1b6ca9727974))
* **transcription:** note della pagina separate dal testo, editor della pagina e pannello del prompt ([344ca9c](https://github.com/nikazzio/glossa/commit/344ca9c3426d6f5cf4f9d9e787abe1c182755517))
* **transcription:** page notes apart from the text, new page editor and prompt panel ([a58c5b1](https://github.com/nikazzio/glossa/commit/a58c5b1a618ff039db09fc6bc8f8f6d28e5d24c0))
* **transcriptions:** catalogue on the Library model, studio fixes, area inks ([d2a20fb](https://github.com/nikazzio/glossa/commit/d2a20fb4ea393297d847e010f898a03fc9b19eb6))
* **transcriptions:** stable studio aligned to the Library, dark-ready theme ([71b8641](https://github.com/nikazzio/glossa/commit/71b86410cce216f381d85d2ef8d01871e0531c0b))
* **transcription:** visore zoom/pan nello Studio ([#221](https://github.com/nikazzio/glossa/issues/221), parte minima) ([2acf589](https://github.com/nikazzio/glossa/commit/2acf5891e23a12719cd72f3cd6b344ab53f33914))
* **translations:** catalogue on the Transcriptions model ([f858dd5](https://github.com/nikazzio/glossa/commit/f858dd505f0f13bb5cbc871145c7970b5a822e09))
* **translations:** pipeline configuration on the shared pieces ([fad857d](https://github.com/nikazzio/glossa/commit/fad857dff19bf9d3ed04a1915bba2f26210364d5))
* **translations:** running veil on the chunk being translated ([23d1d1e](https://github.com/nikazzio/glossa/commit/23d1d1e49cc0693eeeef9b3b456ecfe8cd58deb2))
* **translations:** segment history in the review column ([51eeb05](https://github.com/nikazzio/glossa/commit/51eeb0590957ea812f4b4c0a7938da302a0e8170))
* **translations:** studio layout on the Transcriptions model ([acf4277](https://github.com/nikazzio/glossa/commit/acf42771e14e7cbc0691de00a097025a14f0fd36))
* **translations:** visible saving and verification in the studio ([c463edf](https://github.com/nikazzio/glossa/commit/c463edffc6059de13faa6c165355a491bf5e63ce))
* **ui:** align catalogues, commands and wording across areas ([f85b843](https://github.com/nikazzio/glossa/commit/f85b843c323aa1f7e79c58f678c8d64d5a743196))
* **ui:** align catalogues, commands and wording across areas ([#485](https://github.com/nikazzio/glossa/issues/485)) ([3cf4ac8](https://github.com/nikazzio/glossa/commit/3cf4ac8abbd115eae19f747cbffaac726d13d148))
* **ui:** quicker library and search transitions ([230da0c](https://github.com/nikazzio/glossa/commit/230da0c5c921771c0e464157dac51d36751281cf)), closes [#485](https://github.com/nikazzio/glossa/issues/485)
* **ui:** show every work with one identity block ([5263549](https://github.com/nikazzio/glossa/commit/5263549ef2855e76954b8995a145ce248a5ab114)), closes [#485](https://github.com/nikazzio/glossa/issues/485)
* **vault:** deposito dei file e disponibilità reale ([#217](https://github.com/nikazzio/glossa/issues/217)) ([785199d](https://github.com/nikazzio/glossa/commit/785199dfc1d4a96a6267bada7372277e18bc22da))
* **workspace:** il workspace come contenitore, con le regole della [#213](https://github.com/nikazzio/glossa/issues/213) ([3c0d9b4](https://github.com/nikazzio/glossa/commit/3c0d9b4475b7a7097c5fd3f4ffca98d50ee2d835))
* **workspace:** il workspace diventa un ambito, non un'etichetta ([#213](https://github.com/nikazzio/glossa/issues/213)) ([2028478](https://github.com/nikazzio/glossa/commit/20284785b435ed33fcf73c16a202aaca6da6dfe1))
* **workspace:** rename and delete from the workspace overview ([319cfaf](https://github.com/nikazzio/glossa/commit/319cfafc872fbab196d934d2c596072afed630d6))
* **workspace:** una tabella sola per i collegamenti, casa per i lavori ([#213](https://github.com/nikazzio/glossa/issues/213)) ([3839135](https://github.com/nikazzio/glossa/commit/38391357724c9e81c2e1f45a2a155ce90ca68092))


### 🐛 Bug Fixes

* **a11y:** la spiegazione si raggiunge da tastiera, e il pulsante dice cosa fa ([a863042](https://github.com/nikazzio/glossa/commit/a86304295d940ea0b2507d5ad8c60cca8e6e7be0))
* address Copilot review on discovery/library flow ([#400](https://github.com/nikazzio/glossa/issues/400)) ([04db90b](https://github.com/nikazzio/glossa/commit/04db90b65f73e9017346a6a257bb7da4e3dc2a7f))
* address Copilot review on structured generation PR ([11038b6](https://github.com/nikazzio/glossa/commit/11038b6b22f5df242259f6d5006fb6c502bdc0d4))
* address PR [#490](https://github.com/nikazzio/glossa/issues/490) review and show language varieties ([dad6705](https://github.com/nikazzio/glossa/commit/dad6705c42cb48cbcfef8fd04c93453099841e51))
* address review on viewer cooldown, local image reads and docs ([2e06a41](https://github.com/nikazzio/glossa/commit/2e06a418f309dc564f0ddc03e8805bbf7f2149a6))
* **app:** allow the window to close ([#495](https://github.com/nikazzio/glossa/issues/495)) ([34c0227](https://github.com/nikazzio/glossa/commit/34c02273126c1bfb95ae5897c13190da68700fd2))
* **backup:** handle unsupported format ([28da44b](https://github.com/nikazzio/glossa/commit/28da44b324e4588b6f3bda1f23a2f0c4861418a4))
* **backup:** il backup ricorda tutte le misure, e la tabella degli asset smette di mentire ([3d8fcfd](https://github.com/nikazzio/glossa/commit/3d8fcfdad5e32b19b638d15cc09628a958bc5125))
* **backup:** il ripristino non perde i fatti legati a un lavoro ([d35a597](https://github.com/nikazzio/glossa/commit/d35a597e628e925d814c0b8cc0a26ada45f63435))
* **backup:** la misura giusta, i motivi a parole, il percorso che resta dentro ([3b0e15d](https://github.com/nikazzio/glossa/commit/3b0e15d003636744f8f7498de1ad57fc6c163628))
* **backup:** le colonne si chiedono con un parametro, non con un PRAGMA ([f5451df](https://github.com/nikazzio/glossa/commit/f5451dff25321b8ebaec69a6130a9391a75acf06))
* **backup:** require recovery code in export ([05a250f](https://github.com/nikazzio/glossa/commit/05a250f95c90bfdd0c0b0802e143d8f34261d374))
* **cache:** la scadenza delle ricerche vale dalla prossima ricerca, non dal riavvio ([fc552ea](https://github.com/nikazzio/glossa/commit/fc552ea3cd5d2000bf17243d466c42a3edad1e2b))
* **ci:** falso positivo del controllo CSP su 'wasm-unsafe-eval' ([d2624d7](https://github.com/nikazzio/glossa/commit/d2624d74520f753a3a36fcb38be445e5aa780477))
* **ci:** resolve browser and macro lint failures ([b0abc69](https://github.com/nikazzio/glossa/commit/b0abc698b3d98fa8ba191573ec0644a4e7d77db5))
* **console:** discard stale log reads, keep identical lines ([6e5d2fd](https://github.com/nikazzio/glossa/commit/6e5d2fdc04285c2bac6d10d91ccf0f83ce0f6a3b))
* correct chunk-translated signal and keep cost panel always visible ([fbcfdcf](https://github.com/nikazzio/glossa/commit/fbcfdcf5bb7516cc1917e36296f5090e93f2464f))
* **costs:** make the two chunk-usage writes atomic, aggiorna la UI subito, log non a cascata ([9e46d93](https://github.com/nikazzio/glossa/commit/9e46d93dfe6776772d9660c1e13ef2a40b423986))
* **dashboard:** classificazione materiale + bonifica ricerca discovery ([#401](https://github.com/nikazzio/glossa/issues/401)) ([c7df965](https://github.com/nikazzio/glossa/commit/c7df965d580ad2fab5dcb44a964274ecc45cafaf))
* **db:** add incremental text corpus migration ([745515a](https://github.com/nikazzio/glossa/commit/745515af992eddd240275e2dcda7629e902578f7))
* **db:** la migrazione 4 torna com'era e le riparazioni passano dalla 5 ([da6f94c](https://github.com/nikazzio/glossa/commit/da6f94ceac613f556e0d809a26113757a72f180e))
* **db:** scope sqlx row import to tests ([1b745a3](https://github.com/nikazzio/glossa/commit/1b745a33ad2018aa90a5f21b8bc3e245609f9895))
* **deps:** allineare @tauri-apps/api al motore Rust (2.10) ([cc1b020](https://github.com/nikazzio/glossa/commit/cc1b0206ad0a6fe7ad9a059c461364f813b60921))
* **deps:** allineare @tauri-apps/api al motore Rust, ancora sulla 2.10 ([80d87d2](https://github.com/nikazzio/glossa/commit/80d87d281206ab267c5abc7b3dd5c0b9933d475c))
* **deps:** h2 alla 0.4.16 per l'avviso di sicurezza di ieri ([574ca6a](https://github.com/nikazzio/glossa/commit/574ca6a616045a284a0dd6b3ce7c55f35a9a9a3e))
* **deps:** update audited dependencies ([3acbeec](https://github.com/nikazzio/glossa/commit/3acbeec4ed45c6712b678bb2bfc8a69c8ba3a565))
* **deps:** update serde_json to 1.0.157 for security advisories ([3230451](https://github.com/nikazzio/glossa/commit/3230451d285828d413eb1f1dab76f66c098b6aed))
* **dev:** 404 sui ripieghi JS dei decoder PDF, bloccati da Vite ([21e1cf2](https://github.com/nikazzio/glossa/commit/21e1cf22b924eaca8dd2d5231f0279675b14a41a))
* **dev:** aggiunge wasm-unsafe-eval alla CSP di sviluppo ([9333880](https://github.com/nikazzio/glossa/commit/9333880c6f80ad180dac50721eaca347749fd815))
* **dialog:** use Linux system file picker ([064dadb](https://github.com/nikazzio/glossa/commit/064dadb6dadae6d0441b2ad7129d00e82dc32a51))
* **document:** restore vertical padding on chunk minimap to avoid stray scrollbar ([089d62b](https://github.com/nikazzio/glossa/commit/089d62b2394a2540bbf92921a3b4bb5d4ba2cbec))
* **download:** il ripiego conserva la pagina come arriva, e non la ricomprime ([90079a3](https://github.com/nikazzio/glossa/commit/90079a3447ea32c5e0c0b61da67bb8ad709f5606))
* **download:** quello che il deposito sa già, e quello che l'app non diceva ([f942a8c](https://github.com/nikazzio/glossa/commit/f942a8c98d60621adeec3be7e34521c881757444))
* **download:** un guasto non è la biblioteca che dichiara di non avere una pagina ([5d9136e](https://github.com/nikazzio/glossa/commit/5d9136e969803f5d760302f554a019bbeebc5aa6))
* **download:** una pagina malata non tronca il libro, e la stima guarda le ultime dieci ([1ac1520](https://github.com/nikazzio/glossa/commit/1ac15208b25b0b5e0fd90d9377713f7fbfed7bbd))
* **header:** il titolo in alto trattava Biblioteca/Trascrizioni/Analisi come se dipendessero dal workspace attivo ([6ca73fa](https://github.com/nikazzio/glossa/commit/6ca73fa7d008032a0e0a4a0a42fb6cf40c0f3a00))
* **i18n:** le etichette che mancavano nella configurazione DeepL e altrove ([6b5f44d](https://github.com/nikazzio/glossa/commit/6b5f44dd713bee2040714616f389b4e7e4e05625))
* **input:** keep backup fields on system locale ([1731b35](https://github.com/nikazzio/glossa/commit/1731b353da2f8c5a95a9a3311709d6dd2c522779))
* **jobs,log:** rilievi della revisione — redazione degli indirizzi, errori di lettura, riordino e scorrimento ([8650c0e](https://github.com/nikazzio/glossa/commit/8650c0e61851f188d60b1ade75985aa849b8ea97))
* **jobs:** niente riparte da solo, terminalità su ogni scrittura ([#218](https://github.com/nikazzio/glossa/issues/218)) ([333a2db](https://github.com/nikazzio/glossa/commit/333a2dbaff809e7a372a7cfbc7ceeffd8ae64a98))
* **jobs:** riprendere non consuma un tentativo, e la durata non conta le pause ([#441](https://github.com/nikazzio/glossa/issues/441)) ([8cded17](https://github.com/nikazzio/glossa/commit/8cded1747afa1ec017df0ca46da12caae2597238))
* keep disabled chunk tabs unreachable via keyboard, update log-write test ([bfde91b](https://github.com/nikazzio/glossa/commit/bfde91bc5ea5d54f01bc3e97c7d694bdbf0b0967))
* **library:** address PDF import review findings ([cc5e47a](https://github.com/nikazzio/glossa/commit/cc5e47a5e34e2df9c2e49121c978f6beaefba003))
* **library:** allineare intestazione scheda opera al visore ([5d84799](https://github.com/nikazzio/glossa/commit/5d847999e8205698378dd5a001c07a9402c7ddcf))
* **library:** comandi sulla pagina con stato visibile, abilitazioni corrette, comandi non duplicati ([0cf3702](https://github.com/nikazzio/glossa/commit/0cf37023ae052db50a0db65462d4d89409bf13be))
* **library:** consolidamento robusto a scaricamenti falliti, guide corrette ([2e717e9](https://github.com/nikazzio/glossa/commit/2e717e94a9ba80f8250bd1b42585afa9d5cae882))
* **library:** copertine mancanti e quattro ricerche che non rispondevano ([a0a13ef](https://github.com/nikazzio/glossa/commit/a0a13eff4537e09cf1e4589139676fa5aa3e570d))
* **library:** corregge migrazione che cancellava a catena copie e collezioni ([199a9ee](https://github.com/nikazzio/glossa/commit/199a9eecd914569cf03f0fb32d28faa7edb69ed5))
* **library:** correzioni dalla review — identità della copia PDF, stato sempre visibile, log senza indirizzi ([fe3b658](https://github.com/nikazzio/glossa/commit/fe3b658912622b29df370b76407af2bcecdff5fc)), closes [#462](https://github.com/nikazzio/glossa/issues/462)
* **library:** dati tecnici leggibili, biblioteca a destra, manifest letto invece che riversato ([39e31e1](https://github.com/nikazzio/glossa/commit/39e31e1094b5ffd4b27490be46838309f471606c))
* **library:** dichiara Accept: application/json leggendo un manifesto ([67addbd](https://github.com/nikazzio/glossa/commit/67addbd51c7d6e224751211e50eeb4ec078c43dc))
* **library:** difetti trovati nella revisione del ramo ([9ed6033](https://github.com/nikazzio/glossa/commit/9ed6033bf7dceb9a671f3a1830ac79c35ba5c100))
* **library:** esclusioni rispettate ovunque, chiave biblioteca legacy, misure per pagina ([86d0495](https://github.com/nikazzio/glossa/commit/86d049542e0decff6f4cb51041ed990d31784a8d))
* **library:** il motivo del guasto arriva a schermo, e Cambridge dichiara il vero ([ce8b378](https://github.com/nikazzio/glossa/commit/ce8b3786b38dd0159552bcdf52724f93b3c7cfe2))
* **library:** il motivo del guasto si legge nella lingua di chi usa Glossa ([205ce96](https://github.com/nikazzio/glossa/commit/205ce9649d1f248d87ed83f3ecef79d34897543f))
* **library:** keep picked file paths in the backend during PDF import ([4b50de1](https://github.com/nikazzio/glossa/commit/4b50de1f7a28081746f8a4c2fdee5c33dfc82e9a))
* **library:** keep the cleanup of PDF copies that fail to register ([e2f1df7](https://github.com/nikazzio/glossa/commit/e2f1df71c316fc0e393c04d0c1bb061e6a2f7dd1))
* **library:** la chiave di Europeana non finisce nell'indirizzo della scheda ([5118cf9](https://github.com/nikazzio/glossa/commit/5118cf9a3736f5fd4653a658b519e8681306fc31))
* **library:** la copertina si prende dalla prima pagina quando il manifesto non ne dichiara una ([e8d6d5d](https://github.com/nikazzio/glossa/commit/e8d6d5d5708d59302d0f48a74f6a59a8b5a41c95))
* **library:** la misura chiesta viene scaricata davvero, e ogni comando dice su cosa agisce ([f517137](https://github.com/nikazzio/glossa/commit/f5171372ab706025935ac885d384f83e7ab0f8a1))
* **library:** la pagina conservata compare subito, e dice a che misura ([dcf71c9](https://github.com/nikazzio/glossa/commit/dcf71c9beb4a94477138a71ccf36a5d07c78e807))
* **library:** la pagina di prima resta finché arriva la nuova ([c58037f](https://github.com/nikazzio/glossa/commit/c58037ffc867abb8bbe752c77f8396555a989059))
* **library:** log per aggiungere/rimuovere opere, collegamenti, collezioni ([ebf061b](https://github.com/nikazzio/glossa/commit/ebf061ba5977add8fa9d697103de10ea1f0801fe))
* **library:** log tecnici completi per la ricerca, motivo vero mai scartato ([c2a0350](https://github.com/nikazzio/glossa/commit/c2a03502967e335338dea9e9ec89ea0ffe9ece4e))
* **library:** merge main into library comparison ([8b6f505](https://github.com/nikazzio/glossa/commit/8b6f505bc8e6939845e364184951079fcf622295))
* **library:** miniature che non si ricaricano, icona per le immagini locali ([b121656](https://github.com/nikazzio/glossa/commit/b1216563b357ff9790ea1a78de0ecbfce5a262fb))
* **library:** never ask Gallica for more pixels than the scan and address review findings ([1a59bf0](https://github.com/nikazzio/glossa/commit/1a59bf0581d09a05846019bb09e7c633b990a99a))
* **library:** organize digital copies and inspector sections ([1c6f594](https://github.com/nikazzio/glossa/commit/1c6f59493832fc8ec60071981062ac82cb3a0827))
* **library:** pagina in caricamento coerente in tutto il visore, errori di rete distinti ([fbb67e3](https://github.com/nikazzio/glossa/commit/fbb67e3c01022ab82637a09ec4463c98cd268ccb))
* **library:** pagine/disponibilità/spazio sempre in vista in tab Info ([7c5ba5d](https://github.com/nikazzio/glossa/commit/7c5ba5d06bf7ecc075d1e11435ff6636591a7ea5))
* **library:** prove della ricerca scozzese indipendenti, e l'opera si apre dal visore ([0e6a428](https://github.com/nikazzio/glossa/commit/0e6a4280f8d163150632f5107d336ce73f38aa5f))
* **library:** repair IIIF page viewer ([6f1cd8b](https://github.com/nikazzio/glossa/commit/6f1cd8bb3553a62093eed90f9e02c952a1dedd53))
* **library:** repair PDF import and CI checks ([ab2aae9](https://github.com/nikazzio/glossa/commit/ab2aae9e466ef9000dcea1fb563f76f718e1f33f))
* **library:** review — collezioni che raccontano i guasti, righe e etichette dalle primitive condivise ([8b81295](https://github.com/nikazzio/glossa/commit/8b81295cc7267dbfddae24d6a92e768cde288fbb))
* **library:** review — comandi coerenti, meno viaggi al motore, ritorno al catalogo dopo la rimozione ([a521101](https://github.com/nikazzio/glossa/commit/a5211015148beaf3a9d9a3802255771fb941f497))
* **library:** review — e-codices cercava a vuoto, titoli troncati e copertine sbagliate ([029c4c9](https://github.com/nikazzio/glossa/commit/029c4c9445f19004fb9055535a2b5ac67a7694da))
* **library:** review — il tipo si salva com'è nei dati, e un salvataggio fallito non chiude il campo ([cde4e5d](https://github.com/nikazzio/glossa/commit/cde4e5dc21c658b5c2c1222b19f1ae01fa00cdd4))
* **library:** review — richiesta di archiviazione stabile, comandi coerenti, test più severi ([4e37ee6](https://github.com/nikazzio/glossa/commit/4e37ee6edbc71dda6229b20e5db2561ee20ab3de))
* **library:** review findings on grouping, bulk commands and recognition ([7eec96f](https://github.com/nikazzio/glossa/commit/7eec96fb414a8b9ad2463494118a880d8b4cdde0)), closes [#485](https://github.com/nikazzio/glossa/issues/485)
* **library:** ricerca generica e-codices tornava vuota ([5d66339](https://github.com/nikazzio/glossa/commit/5d6633971a3d0787e4a45c971784da4a7988388c))
* **library:** ricerca generica e-codices tornava vuota per link anteprima scambiato ([1b2cc9d](https://github.com/nikazzio/glossa/commit/1b2cc9dad7ea08004e67bfbd02655260024bc6f9))
* **library:** ricerca vera per Vaticana, Gallica ed e-codices era irraggiungibile dal menu ([214c1a8](https://github.com/nikazzio/glossa/commit/214c1a8135e4887ed0cb2309ed33c1eb3d114590))
* **library:** rilievi della revisione sulla ricerca scozzese ([ef71d8a](https://github.com/nikazzio/glossa/commit/ef71d8a3f4ecc2653022a9460a67007faaa60598))
* **library:** rilievi della revisione, e l'origine in evidenza nei risultati ([b0e2cb7](https://github.com/nikazzio/glossa/commit/b0e2cb79c01894b638337fa74526fedb349a76f8))
* **library:** risincronizza legge la biblioteca anche senza providerKey nei metadati ([0f3e93d](https://github.com/nikazzio/glossa/commit/0f3e93d008e6be39c365116d62ade1da126f5bca))
* **library:** risolti 3 commenti di Copilot sulla PR ([cc4fe01](https://github.com/nikazzio/glossa/commit/cc4fe01a008f9f9ed69e2aab3a04889e53d12631))
* **library:** risolvi i 3 finding della review Copilot su PR [#448](https://github.com/nikazzio/glossa/issues/448) ([9fcbb06](https://github.com/nikazzio/glossa/commit/9fcbb06aec7db11f3e66f8730d712a6d7e23eddd))
* **library:** stato del PDF sempre dichiarato, dentro la sezione del libro ([b0a0842](https://github.com/nikazzio/glossa/commit/b0a084252cf8966573b631cf914e2fc190974ff8)), closes [#462](https://github.com/nikazzio/glossa/issues/462)
* **library:** stop removing works linked to a translation and add the missing retry label ([f7f80a4](https://github.com/nikazzio/glossa/commit/f7f80a4e55f275f2ec32b5eb07054b14762b46f3))
* **library:** titoli veri al posto dei numeri, e niente marcature nei metadati ([2d03d66](https://github.com/nikazzio/glossa/commit/2d03d668a8d07bc1063b0b74c1395202eaae6461))
* **library:** titolo Gallica letto dal campo giusto, Internet Archive riconosciuto per il resync ([c8f7d7e](https://github.com/nikazzio/glossa/commit/c8f7d7e49031581fd6f7e4145e815d2b02c560f3))
* **library:** un record senza provenienza lo dichiara invece di travestirsi ([a4a7413](https://github.com/nikazzio/glossa/commit/a4a741307d35b69b8892e38f3d346068163577df))
* **library:** verify PDFs after merging copies ([e80ae5d](https://github.com/nikazzio/glossa/commit/e80ae5d84a4058b81da4d2edb3cde65745a32fdc))
* **library:** via «primary» dalle schermate, scheda riordinata e misura unica per opera ([bc5c090](https://github.com/nikazzio/glossa/commit/bc5c0903e5911943fe4749bd5a82c62b23c11fd6))
* **linux:** PDF lento perché il WASM del decoder JPEG2000 non partiva ([a7c3753](https://github.com/nikazzio/glossa/commit/a7c3753f24fa88b93c79067b9838906e572e387e))
* **llm:** emetti i vincoli numerici dello schema come interi ([02dca48](https://github.com/nikazzio/glossa/commit/02dca4841a565505599422f4644d79cfa0372564))
* **llm:** i vincoli numerici oltre 2^53 restano come sono ([4084c96](https://github.com/nikazzio/glossa/commit/4084c96ad25bdfa489802910694331e6081171bd))
* make Ollama discovery opt-in ([ffc1503](https://github.com/nikazzio/glossa/commit/ffc15038bd96e74392262e9309949295b979f663))
* **models:** address review findings on temperature, timeouts, data folder and templates ([4be65e4](https://github.com/nikazzio/glossa/commit/4be65e4caec7a455a1e85051ca7008c905299a30))
* **models:** keep typed keys per service, never revive superseded models and allow the zbus advisory ([9397a2c](https://github.com/nikazzio/glossa/commit/9397a2c7f07587ade8bf87f63dbc2d0eff3450a6))
* **ocr:** address review — Gemini explicit cache off, Anthropic sent tokens, live Summary ([d0d7426](https://github.com/nikazzio/glossa/commit/d0d7426b151528755beb07d4ea385503e71626b0))
* **ocr:** corregge scoperta pagine in cache e libreria prompt, sfoltisce la scheda Assistenza ([57805b8](https://github.com/nikazzio/glossa/commit/57805b86b3fe8314e394d236eefc6284e58616e9))
* **ocr:** harden jobs and consolidate schema ([8511c1c](https://github.com/nikazzio/glossa/commit/8511c1c61500861a9669f4afe52305d93f031ab1))
* **ocr:** pagina giusta, prompt per documento, scelta dell'immagine inviata ([1f29fcd](https://github.com/nikazzio/glossa/commit/1f29fcdb4cfc963a8262cb07e5640d60fabc5b0b))
* **ocr:** rinomina scheda OCR, default provider/modello reale, meno testo fisso ([bb77f3e](https://github.com/nikazzio/glossa/commit/bb77f3e63daad6a7b1215e0135f173b0d9ab08cd))
* **ocr:** ripristina lo schema di partenza cosi com'era ([f2eb155](https://github.com/nikazzio/glossa/commit/f2eb1553d52fec26d6b571a7a84fe8a4bfca0355))
* **ocr:** sposta il Log trascrizione nel cassetto in basso, speculare al Log traduzione ([ad7a6d2](https://github.com/nikazzio/glossa/commit/ad7a6d2eaeba6151996977d31336ec3717d45081))
* **ocr:** un prompt per pagina, log completo, errori ritentabili ([8bc1c79](https://github.com/nikazzio/glossa/commit/8bc1c79f48bb50eccfe83ac49987d095da3d10fd))
* **optimize:** due lavori sullo stesso libro non si cancellano più i file a metà ([8d3cb82](https://github.com/nikazzio/glossa/commit/8d3cb8275e2ecea244e5c140f6291fa1940df0c3))
* **optimize:** finalize local optimization ([61a5ff5](https://github.com/nikazzio/glossa/commit/61a5ff5ff19b9ca0a808bb9408d2a0d075bd92fd))
* **optimize:** il pannello dice quale libro, e i due lavori non si sovrappongono ([2a61656](https://github.com/nikazzio/glossa/commit/2a6165697483bb56e81b83f9066c493f9eef23fe))
* **optimize:** queue work without forecast ([7cb52a4](https://github.com/nikazzio/glossa/commit/7cb52a46240556da049597039057db590476a00d))
* **pipeline:** recover prompt templates and polish config panel ([d67e9ef](https://github.com/nikazzio/glossa/commit/d67e9ef61c65837fff25e1c3c2abe020f68afc65)), closes [#489](https://github.com/nikazzio/glossa/issues/489)
* **pipeline:** single menu trigger, titled refine loop, no brief reset ([6d864e7](https://github.com/nikazzio/glossa/commit/6d864e7ac608bf8f7eb4358f8def092074f756e8)), closes [#489](https://github.com/nikazzio/glossa/issues/489)
* **pipeline:** stop showing zero-usage panel for untouched chunks ([b08b1cd](https://github.com/nikazzio/glossa/commit/b08b1cdfb8bb3486d5e3fa65f72aaa7b768511e3))
* **provenance:** il fatto riscritto racconta la chiamata nuova, e sa in quale workspace ([9f5225b](https://github.com/nikazzio/glossa/commit/9f5225bd01282b47062d2c101f187611643d7890))
* **provenance:** il giudice entra nel conto, e l'errore si classifica ([002e9c4](https://github.com/nikazzio/glossa/commit/002e9c437e49df1e5468aab74c59b7b1d82162e0))
* **provenance:** ogni chiamata a un modello lascia un fatto, e il costo è quello vero ([0700986](https://github.com/nikazzio/glossa/commit/07009864427c9168c6c3becc438b03ebb73f3faf))
* risolvi bug pipeline/editor emersi durante test import documenti ([8dbd1ef](https://github.com/nikazzio/glossa/commit/8dbd1ef9d0298784d0cd9d326d27bd76388fe32c))
* **rust:** satisfy updated MSRV lint rules ([72f2a66](https://github.com/nikazzio/glossa/commit/72f2a66c6cfd82daa518d8231ec776f2868d4849))
* **schema:** defer segment asset removal ([1c2c9a0](https://github.com/nikazzio/glossa/commit/1c2c9a0529dcaee599154ff2079a568512eb42bf))
* **search:** filtri a icone, comandi per fonte e testi che dicono qualcosa ([264016e](https://github.com/nikazzio/glossa/commit/264016e57a2970ee25d12067f1a5842cc8f35258))
* **search:** per-library query, paging and parsing fixes ([f92cadb](https://github.com/nikazzio/glossa/commit/f92cadba7da8e227c6e9a20f4ce3d892ded71a05))
* **search:** rilievi della revisione automatica su spiegazioni, comandi e bozza ([e8aa031](https://github.com/nikazzio/glossa/commit/e8aa0314fedabdd4a07e550704fab01176e0e235))
* **search:** stop reading Gallica manifests after each page ([bfb1eda](https://github.com/nikazzio/glossa/commit/bfb1edafbc409f81f4411f14b2e32ac3da3db05e))
* **search:** tentativi dentro il blocco della fonte, riga chiusa più pulita ([545f924](https://github.com/nikazzio/glossa/commit/545f92495418eacdae3eaf845c8ab0eb20b21e6d))
* **search:** via le ultime «i» dalla ricerca, la spiegazione sta sul testo ([93385f8](https://github.com/nikazzio/glossa/commit/93385f85a18ca21b90117c0f42e381a6f771a28a))
* **shell:** match resize-handle header overlay to new h-20 header height ([3ac8d2f](https://github.com/nikazzio/glossa/commit/3ac8d2ff99e1b95069daa702f63f1e20797dc25c))
* **sizing:** il tetto è una politica, non un minimo ([031595d](https://github.com/nikazzio/glossa/commit/031595d2493568383ba37fb790aefe0019bb7140))
* **stats:** correct costs and model attribution ([37d7040](https://github.com/nikazzio/glossa/commit/37d7040a04ddf6465348160ef41616882d9e3003))
* **studio:** calmer top row, compact references, final verification ([20c2764](https://github.com/nikazzio/glossa/commit/20c27649641b781d240eb2bdc2fb8fdf75602bf1)), closes [#489](https://github.com/nikazzio/glossa/issues/489)
* **studio:** preserve views and guard editing ([a094a4a](https://github.com/nikazzio/glossa/commit/a094a4a3029c8546ed38cf000f7b536b3008cc5d))
* **test:** mock iiifProviderService in LibraryCatalogArea tests ([c644125](https://github.com/nikazzio/glossa/commit/c644125581a0058023ecdd9ea704cc58194b7ccb))
* **test:** remove obsolete migration loops ([d99f87a](https://github.com/nikazzio/glossa/commit/d99f87ade98e1336a7639310b8e717fca5983f7c))
* **transcription:** address review on notes, prompt panel and editor ([441caf4](https://github.com/nikazzio/glossa/commit/441caf4ac9ca13094ba63e9bd44401161382a295))
* **transcription:** close review gaps ([45aea83](https://github.com/nikazzio/glossa/commit/45aea8344ec718bed34cac0c5bf9da35000db3f9)), closes [#479](https://github.com/nikazzio/glossa/issues/479)
* **transcription:** collegare un'opera da zero, cambio fonte senza uscita, PDF bianco ([8208b36](https://github.com/nikazzio/glossa/commit/8208b36ef6867557ddcd1a67c80488c8b37e7f78))
* **transcription:** corregge le corse di salvataggio/apertura trovate in revisione PR ([6edafea](https://github.com/nikazzio/glossa/commit/6edafeafc061c98392e7db8a3db396cf1e2cabf1))
* **transcription:** dissolvenza sul cambio fonte, evita lo scatto a vuoto ([ada7b94](https://github.com/nikazzio/glossa/commit/ada7b9418b07b71a0d60fbb9022faab1b1795c81))
* **transcription:** keep page history isolated ([6976fb5](https://github.com/nikazzio/glossa/commit/6976fb53eeff2eeae164e5cfa5d0162a25e124da))
* **transcription:** scatto del testo a ogni pagina, difetti dalla review Copilot su [#480](https://github.com/nikazzio/glossa/issues/480) ([eb98369](https://github.com/nikazzio/glossa/commit/eb983699cd99ab85b617749799a903a42143a26c))
* **transcription:** stato pagina in caricamento/errore, tab Metadati, rifiniture ([eccaed1](https://github.com/nikazzio/glossa/commit/eccaed1949faf751154f10947b11deef91897986))
* **transcription:** un testo per pagina, non per documento ([d8b1fe3](https://github.com/nikazzio/glossa/commit/d8b1fe368f74c1f3870a5bd48957e6e8cd4f18de))
* **ui:** align catalogs and reading surfaces ([5aeafd2](https://github.com/nikazzio/glossa/commit/5aeafd29c9186dc445b61c3d9dde09ea9bff280d))
* **ui:** clarify OCR and unify surfaces ([3f8465e](https://github.com/nikazzio/glossa/commit/3f8465e6326ec56dd6594d30309e73ff4dbe1a3b))
* **ui:** i collegamenti esterni si aprono davvero nel browser di sistema ([9a607db](https://github.com/nikazzio/glossa/commit/9a607db2c9d950d840931b1b6337816d71a3aa53))
* **ui:** la finestra Impostazioni parla una lingua sola ([3211440](https://github.com/nikazzio/glossa/commit/321144096c520f7f131a91c35f9e844207d3921a))
* **ui:** la spiegazione la porta l'etichetta, non una «i» accanto ([2aac1fc](https://github.com/nikazzio/glossa/commit/2aac1fce0b9f4e8f631d55bf2e7f1833a486c172))
* **ui:** nessun comando senza azione, e la voce che mancava nella Dashboard ([2ff02fa](https://github.com/nikazzio/glossa/commit/2ff02fae8187bae7a5080b923a4f10ca2e8074ab))
* **ui:** open links in rendered text in the system browser ([a90bcc9](https://github.com/nikazzio/glossa/commit/a90bcc963aa8726f5e015fde00ee85ee9611a66f))
* **viewer:** 404 sul ripiego JS dei decoder PDF quando il WASM non parte ([d6b1227](https://github.com/nikazzio/glossa/commit/d6b1227fa852b44e2d376df11b8c105fa95fb5e0))
* **viewer:** campo vai-a-pagina larghissimo, PDF con pagine bianche ([aba51aa](https://github.com/nikazzio/glossa/commit/aba51aa7e20ae9189917ca302f112b1c0e0618e8))
* **viewer:** il rail non ricarica le miniature già ottenute ([11d1e93](https://github.com/nikazzio/glossa/commit/11d1e93eb59e1c086c723b73ec25f90f795ddb58))
* **viewer:** lo zoom era murato sotto la soglia dei tasselli, e sette rilievi della review ([6142a73](https://github.com/nikazzio/glossa/commit/6142a7329eb1e231c6128b09d0fe8cf8a32f875b))
* **viewer:** pagine PDF bianche, causa vera nel decoder WASM di pdf.js ([f1c92e1](https://github.com/nikazzio/glossa/commit/f1c92e12e05322043995d4715deb6b07afea839a))
* **workspace:** chi ospita un dizionario lo corregge, non lo riscrive per tutti ([a977514](https://github.com/nikazzio/glossa/commit/a9775148960fa38a21027e1ce1bbb594a8d4c1b6))
* **workspace:** lo spostamento e il suo fatto stanno o cadono insieme ([3debf03](https://github.com/nikazzio/glossa/commit/3debf03dbe2f50f95e0404e6d0b6198ff4e3e17b))


### ⚡ Performance

* **library:** chiedere le misure che la biblioteca tiene già pronte ([6c8bb7d](https://github.com/nikazzio/glossa/commit/6c8bb7d26180364f321d8490c820f20fb5c40769))
* **library:** elenco ricerche senza letture ripetute, Dashboard a schede, CI verde ([88e21e1](https://github.com/nikazzio/glossa/commit/88e21e117f76b3e4340313478ffae82c173f4cd3))
* **library:** il manifesto lo legge il motore, in un passaggio solo ([a806246](https://github.com/nikazzio/glossa/commit/a80624663c214c8bae471cf17ad16bb5ea17155d))
* **library:** riserva più corsia ai tasselli della pagina aperta ([083d9f1](https://github.com/nikazzio/glossa/commit/083d9f18cd7bc4d49d66362dd045c3fd98a88089))
* **library:** traffico di rete separato per visore e download ([bcaf926](https://github.com/nikazzio/glossa/commit/bcaf9264e2025ef7c5b7b023951ed121c870dd4e))
* **library:** una richiesta per pagina, e nessuna fatta due volte ([a8492d2](https://github.com/nikazzio/glossa/commit/a8492d25d1ed6d650edd3e880d0e04364110a181))
* **library:** usa misure già nel manifesto ([799c57f](https://github.com/nikazzio/glossa/commit/799c57f5f40dd9e41404be4c92a521f246c37e68))


### ♻️ Refactoring

* **costs:** make cost/usage tracking robust with real constraints and frozen pricing ([ef173db](https://github.com/nikazzio/glossa/commit/ef173db1f469c4d2f9a5e0ad9f46c3daf4db7558))
* **db:** consolidate block one baseline ([d65039c](https://github.com/nikazzio/glossa/commit/d65039c5423ba46785d5782a40771ec8e6aace31))
* **db:** consolidate private beta schema ([db4c195](https://github.com/nikazzio/glossa/commit/db4c1953f0970e8455fc3c474177b7240ef946c2))
* **db:** fold remaining migrations into a single baseline ([92197fe](https://github.com/nikazzio/glossa/commit/92197fe2c46275e25d690045147a104503833830))
* **db:** fold remaining migrations into a single baseline ([74610e0](https://github.com/nikazzio/glossa/commit/74610e0191916927d6fd7e708272b8853b37982e))
* **db:** le revisioni di trascrizione al modello a eventi (D22) ([b7611ab](https://github.com/nikazzio/glossa/commit/b7611ab82d5968c55c9e37029e32f756c4156fb4))
* **download:** il passo sulla pagina si divide dove chiede e dove scrive ([4298bfc](https://github.com/nikazzio/glossa/commit/4298bfc4fc8a2092f06294a68cadb7a56aab3448))
* **download:** via quello che non serve a scaricare né a occupare meno spazio ([5bfddd0](https://github.com/nikazzio/glossa/commit/5bfddd07cb3957c015765943e7e09b09e9fa3e6f))
* **editor:** reorganize left rail, tab bar, and center header by translation phase ([8d223ca](https://github.com/nikazzio/glossa/commit/8d223ca9e9392b875138fa2a423292e54a7eeff1))
* **library:** colonna informazioni condivisa con la traduzione, a tab ([fccd9f8](https://github.com/nikazzio/glossa/commit/fccd9f81ef1594f646aaa1bd3882aa0cd74e3ee0))
* **library:** comandi e dati della Biblioteca messi in ordine ([a6c5fbe](https://github.com/nikazzio/glossa/commit/a6c5fbea80c712067d17a91825510a44f0f02bc8))
* **library:** i comandi sulla pagina passano nella scheda, come icone ([2396091](https://github.com/nikazzio/glossa/commit/239609171d2de78276176d3142d0f71abbb99e01))
* **library:** il motore delle ricerche diviso per biblioteca ([2326077](https://github.com/nikazzio/glossa/commit/23260776003b320cc6d23af68e6e7e1988b0bc5f))
* **library:** il ritmo di rete ha cinque manopole, e le misure si scelgono per biblioteca ([e142bb6](https://github.com/nikazzio/glossa/commit/e142bb6d3c0d5bc36a59a1ef39a2fb7630ebe620))
* **library:** le impostazioni della Biblioteca in una scheda sola ([f5ee0ba](https://github.com/nikazzio/glossa/commit/f5ee0bae3ba89872efaffc0f7974ab5fede7a3ec))
* **library:** simplify resource panels ([5b9ad69](https://github.com/nikazzio/glossa/commit/5b9ad69f6b6ceb5e039eca8cc4437583d74546bc))
* **llm:** correzioni dalla revisione dello schema unico ([0d9df5d](https://github.com/nikazzio/glossa/commit/0d9df5d0c05080300c5c449f87c2f492325d3c26))
* **llm:** schema di revisione unico per tutti i provider ([d54801c](https://github.com/nikazzio/glossa/commit/d54801c10f8c456d0bd074e4d2045d448cc52a69))
* **pipeline:** merge cost estimate and real usage into one panel in the sidebar ([702a60c](https://github.com/nikazzio/glossa/commit/702a60cdace94b4934f7bffc3a8483babac276c4))
* **pipeline:** swap cost panel and stage-status row placement ([b08b1cd](https://github.com/nikazzio/glossa/commit/b08b1cdfb8bb3486d5e3fa65f72aaa7b768511e3))
* remove dead code across all areas ([4dbe6f5](https://github.com/nikazzio/glossa/commit/4dbe6f5af8caf25447a6139307b2ca34eb1fbb1b))
* remove dead code across all areas ([703d24f](https://github.com/nikazzio/glossa/commit/703d24f726c540ddbcba5448cd5ea446ef3fb697))
* **ui:** reorganize left panel, tab bar, and center header by translation phase ([9e1f9f5](https://github.com/nikazzio/glossa/commit/9e1f9f55a7a8a6d15b4ccd4a4e440eae5f2d3043))

## [1.3.0](https://github.com/nikazzio/glossa/compare/glossa-v1.2.1...glossa-v1.3.0) (2026-07-25)


### ✨ Features

* **glossary:** aggiunge legenda colori evidenziazioni ([#373](https://github.com/nikazzio/glossa/issues/373)) ([fe95c72](https://github.com/nikazzio/glossa/commit/fe95c727452e0826aabd5f4274d4a2f05cc4674f)), closes [#297](https://github.com/nikazzio/glossa/issues/297)
* indicatori chunk e navigazione ([#376](https://github.com/nikazzio/glossa/issues/376)) ([b401f2b](https://github.com/nikazzio/glossa/commit/b401f2bd00506536479ba404a4f48e1269f10b8d))
* path runtime configurabili per il database dell'app (scope ridotto) ([#374](https://github.com/nikazzio/glossa/issues/374)) ([eeb52fc](https://github.com/nikazzio/glossa/commit/eeb52fcaaa4287c7719353dcd5179e9ca5c31d2b))
* **validation:** convalida dati esterni ([#366](https://github.com/nikazzio/glossa/issues/366)) ([efb1b6d](https://github.com/nikazzio/glossa/commit/efb1b6dc7b4ac164b6ab44b90ebb26a5673a95c0))


### 🐛 Bug Fixes

* **security:** limit document imports to user-selected files ([#367](https://github.com/nikazzio/glossa/issues/367)) ([70ba90d](https://github.com/nikazzio/glossa/commit/70ba90d8702f2f7548f14755097523cfd53e23eb))
* **security:** preserve chunk boundaries in model context ([#369](https://github.com/nikazzio/glossa/issues/369)) ([79300fc](https://github.com/nikazzio/glossa/commit/79300fc4218cc2117692bd1c7abcdee2e35464eb))
* **security:** require HTTPS for custom provider endpoints ([#370](https://github.com/nikazzio/glossa/issues/370)) ([78e93c9](https://github.com/nikazzio/glossa/commit/78e93c99671038ccc7f64b8650e1b20a47806a43))
* **security:** tighten production content security policy ([#368](https://github.com/nikazzio/glossa/issues/368)) ([8cefaf6](https://github.com/nikazzio/glossa/commit/8cefaf61cce6c23a44c91d2e1880a203b0d4ce0c))


### ♻️ Refactoring

* estrarre il motore pipeline da usePipeline.ts prima del bridge trascrizione→traduzione ([#372](https://github.com/nikazzio/glossa/issues/372)) ([58d71be](https://github.com/nikazzio/glossa/commit/58d71bed4cd33bee55851fbdd9f3931de2fb9c88))
* rimuove la sandbox legacy ([#362](https://github.com/nikazzio/glossa/issues/362)) ([c8dfd2d](https://github.com/nikazzio/glossa/commit/c8dfd2d3b5ea68a9263a0760a2b68e51f3acbb84))

## [1.2.1](https://github.com/nikazzio/glossa/compare/glossa-v1.2.0...glossa-v1.2.1) (2026-07-21)


### 🐛 Bug Fixes

* **326:** enforce native judge schemas ([#355](https://github.com/nikazzio/glossa/issues/355)) ([743fcba](https://github.com/nikazzio/glossa/commit/743fcba73a6c0758eb958576d8301a350af3f858))

## [1.2.0](https://github.com/nikazzio/glossa/compare/glossa-v1.1.2...glossa-v1.2.0) (2026-07-20)


### ✨ Features

* **326:** anteprima messaggio pipeline per chunk prima del lancio ([#351](https://github.com/nikazzio/glossa/issues/351)) ([d5e881c](https://github.com/nikazzio/glossa/commit/d5e881c9adb8a33a77cc4caf2f369785de592ee6))
* **326:** esempi di traduzione fissi + cache Anthropic opt-in ([#354](https://github.com/nikazzio/glossa/issues/354)) ([ad8413d](https://github.com/nikazzio/glossa/commit/ad8413d96070dce08bd4e35dd5b198f18a903992))
* **326:** temperature opzionale per fase e giudice su tutti i provider ([#352](https://github.com/nikazzio/glossa/issues/352)) ([830d827](https://github.com/nikazzio/glossa/commit/830d827cc89e4868c0ae0672ddc21ac7c0481c78))
* componente Select condiviso, migra i 30 select grezzi ([#323](https://github.com/nikazzio/glossa/issues/323)) ([#349](https://github.com/nikazzio/glossa/issues/349)) ([a63171f](https://github.com/nikazzio/glossa/commit/a63171f89bbbee69f8c46947bbdd5970976e3976))
* **memory:** separa estrazione e riuso della memoria frasi in due schede ([#337](https://github.com/nikazzio/glossa/issues/337)) ([a8fc05a](https://github.com/nikazzio/glossa/commit/a8fc05a47fd337612a248a3368269926804fc515))
* **models:** update OpenAI/Anthropic catalog, curate for translation use ([#334](https://github.com/nikazzio/glossa/issues/334)) ([fccfb1a](https://github.com/nikazzio/glossa/commit/fccfb1a6059cd2e3e8a4b9f3dad01d48e19fc478))


### 🐛 Bug Fixes

* **323:** traduce in italiano il nome della sezione Phrase Memory ([#350](https://github.com/nikazzio/glossa/issues/350)) ([a8003cc](https://github.com/nikazzio/glossa/commit/a8003ccd41ba76747f2aa89a2c11a0edc87c8893))
* **326:** 3 correzioni pipeline a basso sforzo (cache, giudice, token) ([#353](https://github.com/nikazzio/glossa/issues/353)) ([c8a7665](https://github.com/nikazzio/glossa/commit/c8a7665058e33c5e768e8c04e4fc2f2189996723))
* **backup:** non sovrascrivere schema_version + conferma prima del reset DB ([#333](https://github.com/nikazzio/glossa/issues/333)) ([cf68c3e](https://github.com/nikazzio/glossa/commit/cf68c3eddc54851eb15a888b5674ceb39701bbc8))
* elimina il sistema tooltip parallelo, migra a Radix ([#323](https://github.com/nikazzio/glossa/issues/323)) ([#339](https://github.com/nikazzio/glossa/issues/339)) ([e85795e](https://github.com/nikazzio/glossa/commit/e85795e3dc0c6884d1ce0f05baaad339b2699569))
* introduce ESLint e sistema i finding collegati ([#322](https://github.com/nikazzio/glossa/issues/322)) ([#338](https://github.com/nikazzio/glossa/issues/338)) ([a51c700](https://github.com/nikazzio/glossa/commit/a51c700d3e61f3cfaaf6fb826da93a5743c4d630))
* persisti risoluzione audit e ferma il salto di scorrimento in editing ([#336](https://github.com/nikazzio/glossa/issues/336)) ([6ea5c21](https://github.com/nikazzio/glossa/commit/6ea5c215c051fa4ec348a3d4328b7a10ba394922))
* **pipeline:** modal style cleanup + deprecated-model system ([#335](https://github.com/nikazzio/glossa/issues/335)) ([fb30b21](https://github.com/nikazzio/glossa/commit/fb30b2179bac1dcb523caa4950a495b890fc93ee))
* stabilizzare cancellazione e output pipeline ([#329](https://github.com/nikazzio/glossa/issues/329)) ([fd32bb8](https://github.com/nikazzio/glossa/commit/fd32bb87c9aebc4573d5a8687dd0e1714c4f30f1))


### ♻️ Refactoring

* **chunks:** remove legacy mirrors ([#332](https://github.com/nikazzio/glossa/issues/332)) ([f104f42](https://github.com/nikazzio/glossa/commit/f104f421048b1b6cb6f12d6a3312c3d29558f1ec))
* consolida ownership schema e write DB ([#330](https://github.com/nikazzio/glossa/issues/330)) ([ffdafc2](https://github.com/nikazzio/glossa/commit/ffdafc2a579dd0fd92fb79891eeb133b63fcc846))

## [1.1.2](https://github.com/nikazzio/glossa/compare/glossa-v1.1.1...glossa-v1.1.2) (2026-07-10)


### 🐛 Bug Fixes

* pre-2.0 cleanup sweep — legacy debt removal ([#318](https://github.com/nikazzio/glossa/issues/318)) ([8d589cb](https://github.com/nikazzio/glossa/commit/8d589cb0da709850a7798173845029491e21f153))

## [1.1.1](https://github.com/nikazzio/glossa/compare/glossa-v1.1.0...glossa-v1.1.1) (2026-07-04)


### 🐛 Bug Fixes

* correct docs theming, app icon framing and missing IT changelog ([#317](https://github.com/nikazzio/glossa/issues/317)) ([c7dc159](https://github.com/nikazzio/glossa/commit/c7dc15912f8f0e2ad53b8878507dc871d5a0a99d))
* retry GitHub Pages deploy on transient failure ([#315](https://github.com/nikazzio/glossa/issues/315)) ([c6c86f7](https://github.com/nikazzio/glossa/commit/c6c86f7f79ebbeea44da03b1b0a82dad9ab54d7a))

## [1.1.0](https://github.com/nikazzio/glossa/compare/glossa-v1.0.0...glossa-v1.1.0) (2026-07-03)


### ✨ Features

* **#11:** dark mode — light/dark/system ([#278](https://github.com/nikazzio/glossa/issues/278)) ([4390ce8](https://github.com/nikazzio/glossa/commit/4390ce880bb56206258dabc1dddd6e0509ec3ef8))
* **#13:** custom OpenAI-compatible provider profiles ([#284](https://github.com/nikazzio/glossa/issues/284)) ([d745c83](https://github.com/nikazzio/glossa/commit/d745c83200e9720508d4773caab867eb931c6cd3))
* **#22:** workspace shell redesign — hub navigation, status bar, area views ([#282](https://github.com/nikazzio/glossa/issues/282)) ([caa5453](https://github.com/nikazzio/glossa/commit/caa5453a0794f0b92d9a4c427bfa7b5c7ae4063d))
* **#283:** libreria workspace-scoped — glossari filtrati per workspace attivo ([#286](https://github.com/nikazzio/glossa/issues/286)) ([c5d35f1](https://github.com/nikazzio/glossa/commit/c5d35f16a593b221624e153cff3694b8ac3a00e5))
* **#289:** migrazione UI a Radix — finestre, tooltip, menu ([#290](https://github.com/nikazzio/glossa/issues/290)) ([5cec1d1](https://github.com/nikazzio/glossa/commit/5cec1d1853859c59905efb0fcb9d04a0d65fe0e5))
* **#291:** migrazione shell sinistra → shell nuova a tre colonne ([#293](https://github.com/nikazzio/glossa/issues/293)) ([88e842c](https://github.com/nikazzio/glossa/commit/88e842c5f74d77a235897d5dd936a546f11ff3f8))
* **#295:** override runtime del colore accento da Impostazioni ([#306](https://github.com/nikazzio/glossa/issues/306)) ([49d8a82](https://github.com/nikazzio/glossa/commit/49d8a82400ef85a261418fbbf39a2fff8694febc))
* **#68:** pipeline ibrida DeepL-first ([#288](https://github.com/nikazzio/glossa/issues/288)) ([af825b3](https://github.com/nikazzio/glossa/commit/af825b3e2f4414ae499c2fbebfc5e824f2cfc85f))
* **v1.1:** Phase A — Core translator productivity ([#277](https://github.com/nikazzio/glossa/issues/277)) ([9b74b7f](https://github.com/nikazzio/glossa/commit/9b74b7f612dada3904917812503795cc79e4a9e3))


### 🐛 Bug Fixes

* **#301:** persistere le voci del Riepilogo/Operazioni generate prima del primo salvataggio ([#303](https://github.com/nikazzio/glossa/issues/303)) ([61248b0](https://github.com/nikazzio/glossa/commit/61248b0e9112dc7a8c430ed97a4f2e47ac79e560))
* **#304:** scopare la cronologia Operazioni/statistiche per pipeline ([#305](https://github.com/nikazzio/glossa/issues/305)) ([4d938b1](https://github.com/nikazzio/glossa/commit/4d938b191c7c544dc655fe136514e13f0329a725))


### ♻️ Refactoring

* **#295:** estrae ContrastBadge condiviso e corregge chiavi i18n ([#307](https://github.com/nikazzio/glossa/issues/307)) ([826b424](https://github.com/nikazzio/glossa/commit/826b424ce6647fcd453e7e6c45a4248b0e169ab3))
* **#302:** spezza PipelineSidebarSections.tsx in moduli per dominio ([#308](https://github.com/nikazzio/glossa/issues/308)) ([a2cb8c6](https://github.com/nikazzio/glossa/commit/a2cb8c683666a77369243c3af5b2294be94a60ac))

## [1.0.0](https://github.com/nikazzio/glossa/compare/glossa-v0.11.0...glossa-v1.0.0) (2026-06-14)


### ✨ Features

* a11y gate [#255](https://github.com/nikazzio/glossa/issues/255) + typography rebalance & UI font picker ([#268](https://github.com/nikazzio/glossa/issues/268)) ([c76448a](https://github.com/nikazzio/glossa/commit/c76448aa074328e026a88a0341eb8187901cd967))
* multibar UI shell + resizable panels ([#243](https://github.com/nikazzio/glossa/issues/243), [#252](https://github.com/nikazzio/glossa/issues/252), [#258](https://github.com/nikazzio/glossa/issues/258)) ([#271](https://github.com/nikazzio/glossa/issues/271)) ([f708bd7](https://github.com/nikazzio/glossa/commit/f708bd737f0900e741fe7a69768dba785b35caaa))
* polish multibar shell — a11y, resize, overlay & motion ([#272](https://github.com/nikazzio/glossa/issues/272)) ([#274](https://github.com/nikazzio/glossa/issues/274)) ([f18c2e4](https://github.com/nikazzio/glossa/commit/f18c2e42e25bc40612bcec96104584e2a1f4de17))


### ♻️ Refactoring

* harden pipeline streaming path ([#267](https://github.com/nikazzio/glossa/issues/267)) ([54b4569](https://github.com/nikazzio/glossa/commit/54b45696e9da4560eebe551269943a3d9ddd6baf))


### 🔧 Maintenance

* release 1.0.0 ([#275](https://github.com/nikazzio/glossa/issues/275)) ([e75d7a5](https://github.com/nikazzio/glossa/commit/e75d7a561a6bbdfa09ddc540a670627deb930b3f))

## [0.11.0](https://github.com/nikazzio/glossa/compare/glossa-v0.10.0...glossa-v0.11.0) (2026-06-12)


### ✨ Features

* add localization for memories management in English and Italian ([a56be37](https://github.com/nikazzio/glossa/commit/a56be37daae7aa8d3554e56e844adbff17b4f7b2))
* add MemoriesTab component to manage phrase memory entries ([a56be37](https://github.com/nikazzio/glossa/commit/a56be37daae7aa8d3554e56e844adbff17b4f7b2))
* annotation context menu + NotesTab redesign ([#23](https://github.com/nikazzio/glossa/issues/23) [#263](https://github.com/nikazzio/glossa/issues/263)) ([9d284c8](https://github.com/nikazzio/glossa/commit/9d284c81e735012577565594fb7fa250dc0070b4))
* annotation UX improvements ([713c798](https://github.com/nikazzio/glossa/commit/713c798525909e2ae40a8dedfbccccc7f260f215))
* audit results — exhaustive judge, refine loop ([#244](https://github.com/nikazzio/glossa/issues/244) + [#259](https://github.com/nikazzio/glossa/issues/259) + [#231](https://github.com/nikazzio/glossa/issues/231)) ([#249](https://github.com/nikazzio/glossa/issues/249)) ([c06e72a](https://github.com/nikazzio/glossa/commit/c06e72a69bd5de7c7d546368a7b45c1fa226403b))
* auto-insert markdown footnote in translation on annotation save ([c80cbb6](https://github.com/nikazzio/glossa/commit/c80cbb6a6a90cd0fc9a99e71c87be180e072aaab))
* chunk annotations system ([#23](https://github.com/nikazzio/glossa/issues/23)) ([132e8dc](https://github.com/nikazzio/glossa/commit/132e8dc9d930f99e0b054790cace5513b9cba34d))
* create annotation from audit issue with pre-filled anchor and content ([8e34fb2](https://github.com/nikazzio/glossa/commit/8e34fb2302f2b6671caf586e9a8f9da3fc1a022c))
* enhance loading screen with dynamic height and width variables ([a56be37](https://github.com/nikazzio/glossa/commit/a56be37daae7aa8d3554e56e844adbff17b4f7b2))
* implement cost panel in PipelineSidebar with improved positioning logic ([a56be37](https://github.com/nikazzio/glossa/commit/a56be37daae7aa8d3554e56e844adbff17b4f7b2))
* integrate phrase memory management functions in phraseMemoryService ([a56be37](https://github.com/nikazzio/glossa/commit/a56be37daae7aa8d3554e56e844adbff17b4f7b2))
* keyboard shortcuts for power users ([#10](https://github.com/nikazzio/glossa/issues/10)) ([#251](https://github.com/nikazzio/glossa/issues/251)) ([a0cc6c1](https://github.com/nikazzio/glossa/commit/a0cc6c1ef1a05c7293709a9f1af6afab3d801cde))
* phrase memory foundation + semantic search workspace shell ([#7](https://github.com/nikazzio/glossa/issues/7)) ([#205](https://github.com/nikazzio/glossa/issues/205)) ([5c1b0c6](https://github.com/nikazzio/glossa/commit/5c1b0c6c14ae1c5f19d9d84fc39f8bc0f68c3a10))
* remove manual add-annotation button from NotesTab — entry only via context menu ([c740234](https://github.com/nikazzio/glossa/commit/c740234d9f7e0255a1fb41dab25bd3ce19bcc5c5))
* unify footnote rendering via remark-gfm, render annotation notes out-of-text ([5ef5fca](https://github.com/nikazzio/glossa/commit/5ef5fcaebe4015fc0d4469f4eb7bfb123fce5d81))


### 🐛 Bug Fixes

* annotation highlight as background + fix settings color crash + uniform markers ([e94f594](https://github.com/nikazzio/glossa/commit/e94f59438a288dc8a3d3ce432ea8961cd7d1e4e2))
* **annotations:** separate annotation-locate focus from audit focus ([36d99b2](https://github.com/nikazzio/glossa/commit/36d99b253db0aa96f52481b7a159ab033de60082))
* audit highlight stale, date format EU 24h, embedding regen UX ([#265](https://github.com/nikazzio/glossa/issues/265)) ([a77339e](https://github.com/nikazzio/glossa/commit/a77339eaaa1959ed2c4055dfb65b77eb8040fab8))
* clear audit highlight on resolve/chunk-nav; chunk summary shows aggregated stats ([#262](https://github.com/nikazzio/glossa/issues/262) partial) ([1fc3cc3](https://github.com/nikazzio/glossa/commit/1fc3cc35c9b5bc5fad28e104dd780c8572db0602))
* increase non-streaming request timeout 120s → 300s ([#230](https://github.com/nikazzio/glossa/issues/230)) ([9a94057](https://github.com/nikazzio/glossa/commit/9a94057240796b88a08394c07610b26a7428b91c))
* restore footnote numbers in preview + show note number in panel + icon-only locate ([e494487](https://github.com/nikazzio/glossa/commit/e494487bf8b751b3c043d3e20910b6bde66dde21))
* revert schema version bump — ALTER TABLE migration is sufficient for nullable column ([7aa480a](https://github.com/nikazzio/glossa/commit/7aa480a25129e6959f30adea0c8cb3cf1ebfe6c1))
* surface memory logs in the chunk console ([#240](https://github.com/nikazzio/glossa/issues/240)) ([4224a42](https://github.com/nikazzio/glossa/commit/4224a423ed55f480f789b3b797f5ac5a827d803c))
* unify note rendering across source/translation pages ([4233805](https://github.com/nikazzio/glossa/commit/42338050225ce049b8664542eb13afc91f45e284))
* update libraryStore to include memories tab in state management ([a56be37](https://github.com/nikazzio/glossa/commit/a56be37daae7aa8d3554e56e844adbff17b4f7b2))


### ⚡ Performance

* abilita prompt caching OpenAI su path Responses API ([#253](https://github.com/nikazzio/glossa/issues/253)) ([#260](https://github.com/nikazzio/glossa/issues/260)) ([5d732f1](https://github.com/nikazzio/glossa/commit/5d732f155293528f8985c42b93da4284bf2e029b))


### ♻️ Refactoring

* fase 2 structural — split monoliths into focused modules ([#247](https://github.com/nikazzio/glossa/issues/247)) ([ae4acc7](https://github.com/nikazzio/glossa/commit/ae4acc7cbce833067e9ee81519f60e85a49eb849))

## [0.10.0](https://github.com/nikazzio/glossa/compare/glossa-v0.9.0...glossa-v0.10.0) (2026-06-01)


### ✨ Features

* **#139:** backup e ripristino snapshot completo del workspace ([#204](https://github.com/nikazzio/glossa/issues/204)) ([65519a7](https://github.com/nikazzio/glossa/commit/65519a7ea5d1bc8779bf773da1d9dd8b37087ef2))
* ricerca globale documento + sistema evidenziazioni unificato ([#140](https://github.com/nikazzio/glossa/issues/140)) ([#196](https://github.com/nikazzio/glossa/issues/196)) ([45204e3](https://github.com/nikazzio/glossa/commit/45204e30cd8aefb66314633e68273faa760b14a7))


### 🐛 Bug Fixes

* **#197:** document view UX — nav, lock toggle, diff buttons, tooltip ([#200](https://github.com/nikazzio/glossa/issues/200)) ([9b1683f](https://github.com/nikazzio/glossa/commit/9b1683f895ac8b224cc191a5df5009ae46ee1e39))


### ♻️ Refactoring

* **#199:** consolida primitive UI — IconButton CVA, Tooltip, StatusDot, SectionLabel ([#201](https://github.com/nikazzio/glossa/issues/201)) ([dc48d43](https://github.com/nikazzio/glossa/commit/dc48d431c94f8b3b39c6e01c7dcf27f901b033cb))
* **#202:** cleanup UI post-[#199](https://github.com/nikazzio/glossa/issues/199) — split file monolitici, token CSS, err typing ([#203](https://github.com/nikazzio/glossa/issues/203)) ([ff2c2aa](https://github.com/nikazzio/glossa/commit/ff2c2aac807f433b50c81e3f336c957a1dafaa94))

## [0.9.0](https://github.com/nikazzio/glossa/compare/glossa-v0.8.0...glossa-v0.9.0) (2026-05-27)


### ✨ Features

* import robusto DOCX/PDF + rendering tabelle markdown ([#194](https://github.com/nikazzio/glossa/issues/194)) ([bcb5c84](https://github.com/nikazzio/glossa/commit/bcb5c84b03886719ef190cd4ead362b6ee75d7ed))
* pipeline multiple per progetto con PipelineBar ([#162](https://github.com/nikazzio/glossa/issues/162)) ([#179](https://github.com/nikazzio/glossa/issues/179)) ([9a86267](https://github.com/nikazzio/glossa/commit/9a86267bb11572bcea2bf2c859aa051c54e9613e))
* UI style unification — palette, font, design system ([#26](https://github.com/nikazzio/glossa/issues/26), [#129](https://github.com/nikazzio/glossa/issues/129)) ([#195](https://github.com/nikazzio/glossa/issues/195)) ([4a39c82](https://github.com/nikazzio/glossa/commit/4a39c829854bc6244d47dccc131fd029f2379c29))


### 🐛 Bug Fixes

* focus trap + ESC in ConfigDrawer (post-merge) ([ea83f86](https://github.com/nikazzio/glossa/commit/ea83f86e70815f25433077ddd654f5a0e44a691b))

## [0.8.0](https://github.com/nikazzio/glossa/compare/glossa-v0.7.0...glossa-v0.8.0) (2026-05-19)


### ✨ Features

* epic engine refactor — model registry, provider modernization, pipeline architecture ([371ed72](https://github.com/nikazzio/glossa/commit/371ed725d0627e15fcd62e15f8eeae8b0930c97d))
* normalizeImportedText — cleanup testo grezzo prima del chunking ([#158](https://github.com/nikazzio/glossa/issues/158)) ([0f03840](https://github.com/nikazzio/glossa/commit/0f0384017d494a0ba0bb50f5577971e15f034f0d))
* translation workflow redesign — preview status, dry run, full reset ([#176](https://github.com/nikazzio/glossa/issues/176)) ([72b05bd](https://github.com/nikazzio/glossa/commit/72b05bdc605b942d88dbcd379198986f001ad118))

## [0.7.0](https://github.com/nikazzio/glossa/compare/glossa-v0.6.2...glossa-v0.7.0) (2026-05-13)


### ✨ Features

* checkpoint & resume interrupted translations ([#134](https://github.com/nikazzio/glossa/issues/134)) ([e9ef24a](https://github.com/nikazzio/glossa/commit/e9ef24ada5d7eee59575294d643ef1fe79eed70a))
* configurable Ollama host + retry UI feedback ([#125](https://github.com/nikazzio/glossa/issues/125), [#122](https://github.com/nikazzio/glossa/issues/122)) ([#135](https://github.com/nikazzio/glossa/issues/135)) ([ff03bf5](https://github.com/nikazzio/glossa/commit/ff03bf5eb9ed88c8c69611d099c2d137a5c6b18b))
* per-project configurable persona ([#131](https://github.com/nikazzio/glossa/issues/131)) ([93cb88c](https://github.com/nikazzio/glossa/commit/93cb88cb0e8c8dc687c1ffe975bc3baa7a6b67b4))
* pre-flight validation of all pipeline providers before run ([#133](https://github.com/nikazzio/glossa/issues/133)) ([8cc23bf](https://github.com/nikazzio/glossa/commit/8cc23bfec5bb3059e41dc0b04b73c559392a63b9))
* token context overflow detection ([#121](https://github.com/nikazzio/glossa/issues/121)) ([#136](https://github.com/nikazzio/glossa/issues/136)) ([40489df](https://github.com/nikazzio/glossa/commit/40489dfdac1c04d560ef505022d5807a0acbdf8f))


### ♻️ Refactoring

* LlmProvider trait — elimina match provider duplicati (issue [#61](https://github.com/nikazzio/glossa/issues/61)) ([#118](https://github.com/nikazzio/glossa/issues/118)) ([34c8289](https://github.com/nikazzio/glossa/commit/34c828947ee5051e7cb17bd934a7469c12c75660))

## [0.6.2](https://github.com/nikazzio/glossa/compare/glossa-v0.6.1...glossa-v0.6.2) (2026-05-10)


### 🐛 Bug Fixes

* debounce glossary highlight to prevent typing lag (issue [#81](https://github.com/nikazzio/glossa/issues/81)) ([#113](https://github.com/nikazzio/glossa/issues/113)) ([7912035](https://github.com/nikazzio/glossa/commit/79120353b3f563546182ee878fb8461e000cc632))
* structured file logging with rotation and RUST_LOG override ([#114](https://github.com/nikazzio/glossa/issues/114)) ([26f077c](https://github.com/nikazzio/glossa/commit/26f077c3a4f22239f65e8dc9f30e476b0786c4dd))
* UI improvements and bug fixes (issue [#111](https://github.com/nikazzio/glossa/issues/111)) ([#112](https://github.com/nikazzio/glossa/issues/112)) ([a8ae940](https://github.com/nikazzio/glossa/commit/a8ae9401ac1b1006156ab150055fb83a9af64eff))


### ⚡ Performance

* O(1) chunk index + RAF token batching (issue [#101](https://github.com/nikazzio/glossa/issues/101)) ([#117](https://github.com/nikazzio/glossa/issues/117)) ([e9966b7](https://github.com/nikazzio/glossa/commit/e9966b74eaa59c277f1633e2f07f258e429646cb))

## [0.6.1](https://github.com/nikazzio/glossa/compare/glossa-v0.6.0...glossa-v0.6.1) (2026-05-09)


### 🐛 Bug Fixes

* add Ollama backend timeout coverage ([#109](https://github.com/nikazzio/glossa/issues/109)) ([b5069db](https://github.com/nikazzio/glossa/commit/b5069db88f8c35464772789cae48e071c8c3e767))
* bug vari issue [#98](https://github.com/nikazzio/glossa/issues/98) ([#100](https://github.com/nikazzio/glossa/issues/100)) ([883db4c](https://github.com/nikazzio/glossa/commit/883db4c8c0e39a28c8e83783d7cf4bc8dffb3c34))
* logging, DOCX export, API keys WSL2, bug cancellazione traduzioni ([#97](https://github.com/nikazzio/glossa/issues/97)) ([ef460bb](https://github.com/nikazzio/glossa/commit/ef460bb661a640419a59c9250a154ceb8b1bd3e1))

## [0.6.0](https://github.com/nikazzio/glossa/compare/glossa-v0.5.0...glossa-v0.6.0) (2026-05-04)


### ✨ Features

* export dialog, empty states, chunk badge improvements ([#94](https://github.com/nikazzio/glossa/issues/94)) ([a4e9c80](https://github.com/nikazzio/glossa/commit/a4e9c80bf8e47d89fc66821367a5588477dd4f5d))
* InsightsDrawer UX improvements (issue [#91](https://github.com/nikazzio/glossa/issues/91)) ([#92](https://github.com/nikazzio/glossa/issues/92)) ([f41e24b](https://github.com/nikazzio/glossa/commit/f41e24b29049fc2fc242a17c86cdfb839989017d))
* model catalog + token cost estimation ([#77](https://github.com/nikazzio/glossa/issues/77)) ([20a67af](https://github.com/nikazzio/glossa/commit/20a67af8d9f4c02e948050f931519eb6fdd2d613))
* smarter chunking, ImportPreviewDialog refactor, virtual IndexTab ([#90](https://github.com/nikazzio/glossa/issues/90)) ([4bc0215](https://github.com/nikazzio/glossa/commit/4bc0215cbbb35246e207c02b6a6e0c7cf1904efd))


### 🐛 Bug Fixes

* encrypted file fallback when OS keychain is unavailable ([#86](https://github.com/nikazzio/glossa/issues/86)) ([49e6c90](https://github.com/nikazzio/glossa/commit/49e6c90a652a4d6b80e411004fabd4064cc11442))
* frontend watchdog per chunk bloccato in processing ([#95](https://github.com/nikazzio/glossa/issues/95)) ([a84279c](https://github.com/nikazzio/glossa/commit/a84279cb5c9a113dee8addf001710edb89b3d5a8))
* make project persistence resilient to partial saves and corrupt config JSON ([#79](https://github.com/nikazzio/glossa/issues/79)) ([56c7f7b](https://github.com/nikazzio/glossa/commit/56c7f7b0a01b47eee692e267e7a69f44024097ed))
* rifiniture UI/UX configurazione progetto ([#96](https://github.com/nikazzio/glossa/issues/96)) ([bb647ed](https://github.com/nikazzio/glossa/commit/bb647ed2bf83a3ff377bc12f2862da4ec4822be0))


### ⚡ Performance

* split large frontend bundle into vendor chunks ([#76](https://github.com/nikazzio/glossa/issues/76)) ([597321f](https://github.com/nikazzio/glossa/commit/597321f94d17f71ead6e57a201e06004452b8843))

## [0.5.0](https://github.com/nikazzio/glossa/compare/glossa-v0.4.0...glossa-v0.5.0) (2026-04-29)


### ✨ Features

* add markdown-first document pipeline ([#69](https://github.com/nikazzio/glossa/issues/69)) ([82d98ee](https://github.com/nikazzio/glossa/commit/82d98eef9b70111fe4903e6d2c1d68e65c8e0b2a))

## [0.4.0](https://github.com/nikazzio/glossa/compare/glossa-v0.3.1...glossa-v0.4.0) (2026-04-28)


### ✨ Features

* cross-project glossary library, CSV import, glossary highlighting ([#53](https://github.com/nikazzio/glossa/issues/53)) ([249c17b](https://github.com/nikazzio/glossa/commit/249c17bf57e7b0fb41348663c858b4f41d9475e5))
* token tracking, prompt template library, ConfigDrawer redesign (S4-T5a) ([#48](https://github.com/nikazzio/glossa/issues/48)) ([98d2bad](https://github.com/nikazzio/glossa/commit/98d2bad525b26e11d580abea811fe1aff0de71b6))


### 🐛 Bug Fixes

* **judge:** resilient JSON parsing for markdown-wrapped LLM responses ([#54](https://github.com/nikazzio/glossa/issues/54)) ([d51bf0c](https://github.com/nikazzio/glossa/commit/d51bf0cccd756de2a27958c7d0a68786ad5841c3))

## [0.3.1](https://github.com/nikazzio/glossa/compare/glossa-v0.3.0...glossa-v0.3.1) (2026-04-27)


### 🐛 Bug Fixes

* SQLite lock contention, header UI refactor, settings persistence ([#46](https://github.com/nikazzio/glossa/issues/46)) ([f997f4b](https://github.com/nikazzio/glossa/commit/f997f4bbce7e6672cf864f7f90cebddb73102674))

## [0.3.0](https://github.com/nikazzio/glossa/compare/glossa-v0.2.2...glossa-v0.3.0) (2026-04-27)


### ✨ Features

* **chunks:** Step 1 — protect completed translations from silent data loss ([#37](https://github.com/nikazzio/glossa/issues/37)) ([190aa11](https://github.com/nikazzio/glossa/commit/190aa11ad5da7f3645757f1067c168332eeab397))
* enhance project autosave and database schema ([#44](https://github.com/nikazzio/glossa/issues/44)) ([5ba746d](https://github.com/nikazzio/glossa/commit/5ba746daa98363fcd0554c6f57f13e57c608ffca))
* enhance translation pipeline with chunking and quality assessment ([#34](https://github.com/nikazzio/glossa/issues/34)) ([7b5cbf7](https://github.com/nikazzio/glossa/commit/7b5cbf746ec62a3a76acbb010e94e11fe3547d09))
* **pipeline:** Step 2 — per-chunk replay & audit drill-down ([#38](https://github.com/nikazzio/glossa/issues/38)) ([572dd17](https://github.com/nikazzio/glossa/commit/572dd179ae83154bd1ebdef446713e4ee91d872e))
* Sprint 1 — security & robustness hardening ([#36](https://github.com/nikazzio/glossa/issues/36)) ([dfd4383](https://github.com/nikazzio/glossa/commit/dfd438300253fd418ca67a026841ef441b90bcda))


### ♻️ Refactoring

* extract chunk management logic into a dedicated chunksStore… ([#39](https://github.com/nikazzio/glossa/issues/39)) ([3521ef3](https://github.com/nikazzio/glossa/commit/3521ef3981f4cf0b75a948f11533a179cf7c1e14))

## [0.2.2](https://github.com/nikazzio/glossa/compare/glossa-v0.2.1...glossa-v0.2.2) (2026-04-19)


### 🐛 Bug Fixes

* configure tauri updater for release builds ([#31](https://github.com/nikazzio/glossa/issues/31)) ([3a0a9d6](https://github.com/nikazzio/glossa/commit/3a0a9d6e50b1b706693ef061792f03cc3f3c9fdd))

## [0.2.1](https://github.com/nikazzio/glossa/compare/glossa-v0.2.0...glossa-v0.2.1) (2026-04-19)


### 🐛 Bug Fixes

* restore saved translations when reopening projects ([#27](https://github.com/nikazzio/glossa/issues/27)) ([a549c68](https://github.com/nikazzio/glossa/commit/a549c686d7c073eef163d64ddb1a430ca3f27119))

## [0.2.0](https://github.com/nikazzio/glossa/compare/glossa-v0.1.0...glossa-v0.2.0) (2026-04-18)


### ✨ Features

* add accessibility and UI polish ([0286b4f](https://github.com/nikazzio/glossa/commit/0286b4f457fb286a5d30743deaa09cd0f40e114c))
* add accessibility and UI polish ([63d16af](https://github.com/nikazzio/glossa/commit/63d16afb15e3f1fe4be7e378dea93b90d3f996c2))
* Add chunking toggle and language support ([d146591](https://github.com/nikazzio/glossa/commit/d14659171a6ada38cc077104f39c98d61a17653e))
* add CI/CD with release-please and cross-platform builds ([01ed4e0](https://github.com/nikazzio/glossa/commit/01ed4e00dc362abbef61cf31d9b2241712212699))
* add Ollama support and streaming responses ([9c5fcf1](https://github.com/nikazzio/glossa/commit/9c5fcf19febcb892f8c99ec565c99850cb78d80e))
* add project management and file import/export ([a2ac668](https://github.com/nikazzio/glossa/commit/a2ac6686c5e26ad384cadc7fbcc2a2c781c5c773))
* add Tauri v2 desktop shell ([7124120](https://github.com/nikazzio/glossa/commit/7124120770d2ec24ee6dd667e4341937ad0425f6))
* complete i18n integration with English and Italian translations ([3adb805](https://github.com/nikazzio/glossa/commit/3adb805fcf0ac3300707612a419ef1f53668677c))
* Initialize TransLab AI Studio application ([6fbae65](https://github.com/nikazzio/glossa/commit/6fbae656bb3605cc88a6d883ef091c1be60ffcd1))
* migrate LLM calls to Rust backend, add SQLite data layer ([e833670](https://github.com/nikazzio/glossa/commit/e8336707b3b12de9cc5f33d820a76507551a88f1))
* secure API keys via OS Keychain (keyring crate) ([a28a9f9](https://github.com/nikazzio/glossa/commit/a28a9f9354f8763f2f0c4f9ed32a5f821aeb57b9))
* structured error handling with retry, toasts, and inline errors ([9598e3c](https://github.com/nikazzio/glossa/commit/9598e3ceb553d45e9c5572b71a6ca00bc99c2e66))


### ♻️ Refactoring

* decompose monolithic App into modular architecture ([fb6611b](https://github.com/nikazzio/glossa/commit/fb6611b5376426be6eae30d021f4e4486fda5278))
