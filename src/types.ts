import type { WorkspaceIconKey } from './workspaceIdentity';

export type ModelProvider = 'gemini' | 'openai' | 'anthropic' | 'deepseek' | 'ollama' | 'custom' | 'deepl';

export interface CustomProviderProfile {
  id: string;
  name: string;
  baseUrl: string;
  requiresApiKey: boolean;
}

/** Un criterio che la biblioteca cerca davvero nel proprio catalogo. Dove
 *  manca, il criterio filtra soltanto i risultati già arrivati. */
export type IIIFSearchField = 'title' | 'author' | 'publisher' | 'material' | 'years' | 'phrase';

/** Che cosa è una fonte: una raccolta che indicizza altre istituzioni, una
 *  biblioteca che risponde del proprio fondo, o l'indirizzo diretto. */
export type IIIFProviderKind = 'aggregator' | 'library' | 'directUrl';

/** Come ci si arriva oggi: cercando per parole, solo con un identificativo
 *  perché una ricerca da interrogare non esiste, oppure con la ricerca ferma
 *  perché il servizio respinge le richieste automatiche. */
export type IIIFSearchAvailability = 'searchable' | 'directOnly' | 'paused';

export interface IIIFProvider {
  key: string;
  label: string;
  aliases: string[];
  placeholder: string;
  isEnabled: boolean;
  resolver: string;
  searchHandler: string | null;
  supportsDirectResolution: boolean;
  supportsSearch: boolean;
  kind: IIIFProviderKind;
  availability: IIIFSearchAvailability;
  /** La pagina di ricerca della biblioteca sul suo sito, con `{query}` dove
   *  vanno le parole scritte. Vuota dove non esiste. */
  siteSearch: string;
  searchFields: IIIFSearchField[];
}

export interface IIIFManifestPreview {
  manifestUrl: string;
  title: string;
  creator: string | null;
  date: string | null;
  description: string | null;
  thumbnailUrl: string | null;
  language: string | null;
  volume: string | null;
  subjects: string[];
  itemCount: number | null;
  materialType: string | null;
  /** Letti dal `metadata` del manifesto stesso, quando lo dichiara — qui non
   *  c'è una risposta strutturata della biblioteca da cui leggerli con
   *  certezza, a differenza di un risultato di ricerca. */
  contributors: string[];
  publisher: string | null;
  rights: string[];
  physicalDescription: string | null;
  holdingInstitution: string | null;
  /** `homepage` nello standard IIIF: la pagina pensata per un lettore umano,
   *  non il manifesto tecnico (`manifestUrl`). */
  pageUrl: string | null;
}

export interface IIIFMatchHint {
  section: string | null;
  text: string;
}

export interface IIIFDiscoveryResult {
  id: string;
  title: string;
  creator: string | null;
  date: string | null;
  description: string | null;
  thumbnailUrl: string | null;
  mediaType: string | null;
  collection: string | null;
  language: string | null;
  volume: string | null;
  subjects: string[];
  /** Quante pagine, quando la biblioteca lo dichiara nella ricerca. */
  itemCount: number | null;
  manifestUrl: string;
  /** Autori, curatori o traduttori oltre al primo (`creator`). */
  contributors: string[];
  publisher: string | null;
  /** Licenza o stato del diritto d'autore, spesso più di una dichiarazione. */
  rights: string[];
  /** Descrizione fisica del documento (supporto, misure): non è `mediaType`. */
  physicalDescription: string | null;
  /** Fondo e segnatura presso l'istituto che conserva l'originale. */
  holdingInstitution: string | null;
  /** Collegamento alla scheda del catalogo cartaceo/archivistico. */
  catalogUrl: string | null;
  /** La pagina web dell'opera sul sito della biblioteca, per un lettore umano
   * — non il manifesto IIIF (`manifestUrl`) né la scheda del catalogo cartaceo
   * (`catalogUrl`). */
  pageUrl: string | null;
  /**
   * Se quel libro si apre davvero, quando lo si sa.
   *
   * `null` è «non controllato»: un catalogo elenca anche materiale che non ha
   * una riproduzione. `false` si scrive solo quando la biblioteca dichiara di
   * non avere quel libro — un servizio fermo o una rete lenta riguardano oggi,
   * non l'opera.
   */
  openable?: boolean | null;
  /** Dove la biblioteca dice di aver trovato le parole: sezione e testo, senza
   *  marcatori. Assente quando la biblioteca non lo dice. */
  matchHints?: IIIFMatchHint[];
  /**
   * Tutto il resto che la biblioteca ha dichiarato e che non ha un campo suo,
   * com'è arrivato. Il motore lo omette quando è vuoto, quindi qui è
   * facoltativo. Non è una struttura su cui costruire logica: è un deposito.
   */
  raw?: Record<string, string[]>;
}

export type SourceCard = IIIFDiscoveryResult | (IIIFManifestPreview & { id: string });

export function isManifest(card: SourceCard): card is IIIFManifestPreview & { id: string } {
  // `materialType` esiste solo sulla scheda ricavata dal manifesto. Il numero
  // di pagine non distingue più niente: adesso lo dichiarano entrambe.
  return 'materialType' in card;
}

/** Tentativo automatico (best-effort) di riconoscere il tipo materiale dai metadati
 * disponibili. Se nessuna parola chiave nota è presente, resta 'iiif' — mai bloccante,
 * sempre correggibile a mano quando la gestione manuale sarà disponibile (#398). */
export function classifySourceKind(card: SourceCard): SourceKind {
  const haystack = [
    isManifest(card) ? card.materialType : card.mediaType,
    isManifest(card) ? null : card.collection,
    card.subjects.join(' '),
  ].filter((value): value is string => Boolean(value)).join(' ').toLowerCase();

  if (/manuscript|manoscritt/.test(haystack)) return 'manuscript';
  if (/print|stamp|incunab|imprint/.test(haystack)) return 'print';
  return 'other';
}

/** Un'opera precisa di una biblioteca, riconosciuta in quello che è stato
 *  scritto: un indirizzo, una segnatura, un identificativo. */
export interface IIIFRecognition {
  providerKey: string;
  docId: string;
}

/**
 * Solo la natura fisica dell'originale (manoscritto, stampa...): il formato
 * del file (IIIF/PDF/pagina web) è già tracciato per copia su
 * `LibrarySourceVersion.versionKind`, non è un fatto anagrafico dell'opera.
 * Ogni biblioteca dichiara questo dato a modo suo — non è un enum chiuso,
 * `manoscritto`/`stampa`/`altro` sono solo i valori riconosciuti in automatico.
 */
export type SourceKind = string;

export interface AddSourceToLibraryInput {
  manifestUrl: string;
  title: string;
  description: string | null;
  kind: SourceKind;
  creator: string | null;
  date: string | null;
  thumbnailUrl: string | null;
  language: string | null;
  subjects: string[];
  /** Da quale biblioteca viene: è un fatto che non cambia mai. */
  providerKey: string | null;
  /** Identificativo dell'opera presso quella biblioteca. */
  externalId: string | null;
  mediaType: string | null;
  materialType: string | null;
  collection: string | null;
  volume: string | null;
  /** Pagine dichiarate dal manifesto, quando la ricerca le ha già lette. */
  itemCount: number | null;
  workspaceId?: string;
  /** Autori, curatori o traduttori oltre al primo (`creator`). */
  contributors: string[];
  publisher: string | null;
  /** Licenza o stato del diritto d'autore, spesso più di una dichiarazione. */
  rights: string[];
  /** Descrizione fisica del documento (supporto, misure): non è `mediaType`. */
  physicalDescription: string | null;
  /** Fondo e segnatura presso l'istituto che conserva l'originale. */
  holdingInstitution: string | null;
  /** Collegamento alla scheda del catalogo cartaceo/archivistico. */
  catalogUrl: string | null;
  /** La pagina web dell'opera sul sito della biblioteca, per un lettore
   * umano — non il manifesto IIIF né la scheda del catalogo cartaceo. */
  pageUrl: string | null;
  /**
   * Tutto il resto che la biblioteca ha dichiarato e che non ha un campo suo,
   * com'è arrivato: chiave con il nome che le dà la biblioteca, valori in
   * elenco perché molti campi si ripetono. Si conserva per intero anche se
   * oggi nessuna schermata lo mostra — rifare la ricerca domani per un dato che
   * avevamo già in mano è lavoro sprecato, e la biblioteca potrebbe non
   * ridarlo uguale.
   */
  raw: Record<string, string[]>;
}

/** A che punto è il lavoro su un'opera: il passo più avanzato raggiunto. */
export type WorkStage = 'none' | 'transcribing' | 'transcribed' | 'translated';

/** Un'opera archiviata resta in catalogo ma fuori dai risultati normali. */
export type SourceStatus = 'active' | 'archived';

/**
 * Tutti i campi anagrafici di un'opera che il motore sa correggere a mano. I
 * nomi sono quelli della tabella: un secondo vocabolario in camelCase sarebbe
 * solo una tabella di traduzione da tenere allineata.
 *
 * Il motore e il database accettano una correzione per ognuno di questi;
 * quali siano davvero modificabili da schermata è una scelta a parte, ancora
 * da fare.
 */
export const SOURCE_FIELDS = [
  'title', 'kind', 'primary_language', 'creator', 'date',
  'publisher', 'contributors', 'rights', 'physical_description', 'subjects', 'volume', 'description',
  'origin_place', 'provenance', 'notes', 'series', 'genre_form', 'standard_identifier', 'coverage', 'related_works',
] as const;

export type SourceField = (typeof SOURCE_FIELDS)[number];

/** Un'opera senza nessun dato anagrafico oltre al titolo. */
export const EMPTY_SOURCE_FIELDS = Object.fromEntries(
  SOURCE_FIELDS.map((field) => [field, null]),
) as Record<SourceField, string | null>;

/** Con cosa si uniscono i valori di un campo che ne porta più d'uno: si legge
 *  così e si corregge così, perché due forme diverse per lo stesso campo
 *  costringerebbero a indovinare quale usare quando si scrive. */
export const MULTI_VALUE_SEPARATOR = ' · ';

/** I campi che, lato biblioteca, arrivano come più valori insieme (uniti da
 *  `MULTI_VALUE_SEPARATOR` in visualizzazione e nella correzione a mano). */
export const MULTI_VALUE_SOURCE_FIELDS: ReadonlySet<SourceField> = new Set([
  'contributors', 'rights', 'subjects', 'provenance', 'genre_form', 'coverage', 'related_works',
]);

/** Valori per campo: come correzioni, oppure come originali della biblioteca. */
export type SourceFieldValues = Partial<Record<SourceField, string>>;

/** Un'etichetta che raccoglie opere: un'opera può stare in più collezioni. */
export interface SourceCollection {
  id: string;
  name: string;
  createdAt: string;
}

export interface LibrarySource {
  id: string;
  title: string;
  kind: SourceKind;
  primaryLanguage: string | null;
  externalRef: string | null;
  status: SourceStatus;
  archivedAt: string | null;
  createdAt: string;
}

/** Una riga del catalogo della Biblioteca: la fonte più ciò che serve a
 *  mostrarla senza aprirla. */
export interface CatalogCopy extends LibrarySourceVersion {
  pages: number | null;
  localPages: number;
  bytes: number;
  sizes: LibraryCatalogEntry['sizes'];
  hasDocument: boolean;
  principalSize: string | null;
}

export interface LibraryCatalogEntry {
  copies?: CatalogCopy[];
  /** Per le opere nate da un PDF, file sul disco e copia che contiene le immagini. */
  importedPdf?: { bytes: number | null; imageVersionId: string | null };
  source: LibrarySource;
  versionId: string | null;
  manifestUrl: string | null;
  thumbnailUrl: string | null;
  /** Tutti i campi anagrafici come si mostrano, correzioni a mano comprese. */
  fields: Record<SourceField, string | null>;
  /** Pagine dichiarate dal manifesto, quando si è già letto. */
  expectedPages: number | null;
  /** Pagine davvero presenti sul computer. */
  localPages: number;
  /** Quanto occupano quelle pagine: serve alla conferma di «libera spazio». */
  localBytes: number;
  /**
   * Le cartelle di misura presenti nel deposito. La principale è quella con cui
   * il libro è stato scaricato; le altre sono pagine prese a parte, e
   * distinguerle evita di chiamare incompleto un libro che non lo è.
   */
  sizes: { sizeTag: string; pages: number; bytes: number; missing: number; derived: boolean }[];
  /**
   * Quale delle misure è la principale, **come la dichiara il deposito**.
   *
   * Non si ricava confrontando i conteggi: due misure con lo stesso numero di
   * pagine — lo stesso libro scaricato due volte con tetti diversi — renderebbero
   * la scelta casuale, e da lì sbaglierebbero sia l'aggiunta «più 3 a risoluzione
   * piena» sia il conto delle pagine che la biblioteca non serve.
   */
  principalSize: string | null;
  /** I workspace a cui è collegata: un'opera può stare in più posti (#213). */
  workspaces: { workspaceId: string; workspaceName: string; isOrigin: boolean }[];
  /**
   * Chiave della biblioteca nel registro dei provider: decide il profilo di rete
   * dello scaricamento e la cartella nel deposito.
   */
  providerKey: string | null;
  /** Solo i campi corretti a mano, col valore che aveva dato la biblioteca. */
  original: SourceFieldValues;
  /** Le collezioni a cui l'opera è stata aggiunta. */
  collections: { id: string; name: string }[];
  /** Trascrizioni e traduzioni nate da quest'opera. */
  stage: WorkStage;
}

export interface LibrarySourceVersion {
  id: string;
  sourceId: string;
  label: string;
  versionKind: 'iiif_manifest' | 'pdf' | 'edition' | 'copy' | 'other';
  sourceUrl: string | null;
  isPrimary: boolean;
  createdAt: string;
  /** Pagine dichiarate dal manifesto di **questa** copia (non dell'opera). */
  expectedPages: number | null;
  /** Chiave della biblioteca nel registro dei provider, per questa copia. */
  providerKey: string | null;
  declarationOrigin?: string | null;
  declaredLabel?: string | null;
}

export interface LibrarySourceDetail {
  source: LibrarySource;
  versions: LibrarySourceVersion[];
  linkedWorkspaceIds: string[];
  creator: string | null;
  date: string | null;
  /** Solo i campi corretti a mano, col valore che aveva dato la biblioteca. */
  original: SourceFieldValues;
  collections: { id: string; name: string }[];
  language: string | null;
  subjects: string[];
  publisher: string | null;
  volume: string | null;
  /** Autori, curatori o traduttori oltre al primo (`creator`). */
  contributors: string[];
  /** Licenza o stato del diritto d'autore, spesso più di una dichiarazione. */
  rights: string[];
  /** Descrizione fisica del documento (supporto, misure): non è il tipo di materiale. */
  physicalDescription: string | null;
  /** Fondo e segnatura presso l'istituto che conserva l'originale. */
  holdingInstitution: string | null;
  /** Collegamento alla scheda del catalogo cartaceo/archivistico. */
  catalogUrl: string | null;
  /** La pagina web dell'opera sul sito della biblioteca, per un lettore umano. */
  pageUrl: string | null;
  /** Testo libero dichiarato dalla biblioteca (o scritto a mano all'aggiunta). */
  description: string | null;
  /** Chiave della biblioteca nel registro dei provider: risolve l'etichetta
   * leggibile e ripulisce `source.externalRef` dal suo prefisso. */
  providerKey: string | null;
  /** Dove è stato scritto o stampato il volume — non l'editore moderno. */
  originPlace: string | null;
  /** Catena cronologica di chi lo ha posseduto prima della biblioteca attuale. */
  provenance: string[];
  /** Testo libero, sempre di Niki: non viene mai da nessuna biblioteca. */
  notes: string | null;
  /** Collana editoriale o fondo con titolo proprio, col numero di volume nella
   *  collana — diverso da `volume`, che è il volume/fascicolo fisico dell'opera. */
  series: string | null;
  /** Genere/forma testuale (es. "trattato", "salterio") — diverso da `source.kind`,
   *  che è la natura fisica dell'originale. */
  genreForm: string[];
  /** ISBN/ISSN o segnatura normalizzata, quando esiste. */
  standardIdentifier: string | null;
  /** Di cosa/quale epoca parla il contenuto — non quando è stato fatto il libro. */
  coverage: string[];
  /** Rimandi ad altre edizioni/traduzioni note alla biblioteca stessa — non il
   *  collegamento interno di Glossa a trascrizioni/traduzioni. */
  relatedWorks: string[];
}

export type AnnotationType = 'comment' | 'doubt' | 'problem' | 'approved';

export interface Annotation {
  id: string;
  chunkId: string;
  pipelineId: string;
  type: AnnotationType;
  content: string;
  anchorText?: string | null;
  sequence: number;
  createdAt: string;
}
export type ModelReasoningClass = 'reasoning' | 'non_reasoning' | 'optional';
/** `unavailable`: il provider non lo offre più; resta per configurazioni e storico. */
export type ModelStatus = 'stable' | 'preview' | 'unavailable';
export type QualityRating = 'critical' | 'poor' | 'fair' | 'good' | 'excellent';
export type ChunkStatus = 'ready' | 'processing' | 'completed' | 'error';
export type DocumentLayoutPreference = 'auto' | 'standard' | 'book';
export type OllamaStatus = 'unknown' | 'connected' | 'disconnected';
export type DocumentFormat = 'plain' | 'markdown';
export type DocumentRenderProfile = 'plain-text' | 'markdown';
export type ExperimentalImportMode = 'docx-markdown';
export type OllamaThinkLevel = boolean | 'low' | 'medium' | 'high';
export type ReasoningEffortLevel = 'none' | 'minimal' | 'low' | 'medium' | 'high' | 'xhigh' | 'max';
export type StageRole = 'translation' | 'refine' | 'format' | 'deepl-translation';
export type PipelineMode = 'standard' | 'editorial' | 'deepl-hybrid';
export type PipelineRunStatus = 'idle' | 'running' | 'completed' | 'interrupted';

/** A translation pipeline entity as stored in the DB. */
export interface Pipeline {
  id: string;
  projectId: string;
  name: string;
  mode: PipelineMode;
  runStatus: PipelineRunStatus;
  lastRunConfig: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Un modello scelto fuori dalla pipeline, coi suoi parametri. */
export interface ModelChoiceValue {
  provider: ModelProvider;
  model: string;
  options?: ProviderRuntimeConfig;
}

export interface OllamaConfig {
  temperature?: number;
  topP?: number;
  seed?: number | null;
  keepAlive?: string | number;
  think?: OllamaThinkLevel;
  numCtx?: number | null;
  numPredict?: number | null;
  useAdvancedOptions?: boolean;
  advancedOptions?: Record<string, unknown>;
}

export interface OpenAICacheConfig {
  promptCacheKey?: string;
  promptCacheRetention?: 'in_memory' | '24h';
  reasoningEffort?: ReasoningEffortLevel;
  /** 0.0-2.0. Only applied when reasoning is effectively off (GPT-5.x rejects it while reasoning). */
  temperature?: number;
}

export interface DeepSeekConfig {
  reasoningEffort?: ReasoningEffortLevel;
  /** 0.0-2.0. Ignored (no-op, no error) while DeepSeek-v4 thinking mode is active. */
  temperature?: number;
  /** Aggiunto all'invio: il massimo del modello, ragionamento compreso. */
  maxOutputTokens?: number;
}

export interface GeminiCacheConfig {
  explicitCaching?: boolean;
  cacheTtlSeconds?: number;
  reasoningEffort?: ReasoningEffortLevel;
  /** 0.0-2.0. Solo Gemini 2.5, 3 e 3.1: dalla 3.5 Google chiede di non inviarla. */
  temperature?: number;
}

export interface DeeplConfig {
  /** DeepL API code; empty string selects automatic source detection. */
  sourceLang?: string;
  targetLang?: string;
  modelType?: 'latency_optimized' | 'quality_optimized' | 'prefer_quality_optimized';
  formality?: 'default' | 'more' | 'less' | 'prefer_more' | 'prefer_less';
  context?: string;
  preserveFormatting?: boolean;
  glossaryId?: string;
  showBilledCharacters?: boolean;
}

export interface DeeplLanguageInfo {
  language: string;
  name: string;
  supportsFormality?: boolean;
}

export interface AnthropicConfig {
  /** 0.0-1.0. The UI always resolves this to a concrete value (default 0) once the control renders. */
  temperature?: number;
  /** Opt-in, off by default: attach cache_control to cacheable blocks. Off by
   * default because Anthropic caching (unlike OpenAI/Gemini/DeepSeek) costs a
   * write premium with no benefit unless chunks are worked through close together. */
  enableCaching?: boolean;
  /** Only meaningful when enableCaching is true: use the 1-hour TTL instead of
   * the 5-minute default (2x write cost instead of 1.25x). */
  extendedCacheTtl?: boolean;
  reasoningEffort?: ReasoningEffortLevel;
  /** Aggiunto all'invio: il massimo del modello, ragionamento compreso. */
  maxOutputTokens?: number;
}

export interface ProviderRuntimeConfig {
  ollama?: OllamaConfig;
  openai?: OpenAICacheConfig;
  deepseek?: DeepSeekConfig;
  gemini?: GeminiCacheConfig;
  deepl?: DeeplConfig;
  anthropic?: AnthropicConfig;
}

export interface GlossaryEntry {
  id?: string;
  term: string;
  translation: string;
  notes?: string;
  /**
   * La voce è stata corretta **in questo workspace** (#213): quello che si
   * legge non è il valore del dizionario. Vale solo quando le voci sono state
   * chieste per un workspace.
   */
  overridden?: boolean;
}

// A hand-picked, already-approved chunk translation used as a few-shot style
// example. Folded into the cacheable static block (unlike Phrase Memory,
// which is per-chunk and lives in the non-cacheable stage-instructions block).
export interface FewShotExample {
  id: string;
  sourceChunkId?: string;
  sourceText: string;
  targetText: string;
  label?: string;
}

export interface Glossary {
  id: string;
  name: string;
  description?: string;
  sourceLanguage: string;
  targetLanguage: string;
  createdAt: string;
  workspaceId?: string;
}

export interface PipelineStageConfig {
  id: string;
  name: string;
  role?: StageRole;
  prompt: string;
  model: string;
  provider: ModelProvider;
  enabled: boolean;
  providerOptions?: ProviderRuntimeConfig;
  customProviderId?: string;
}

export interface Footnote {
  id: string;
  marker: string;
  text: string;
}

export interface FootnoteDefinition {
  id: string;
  text: string;
}

export interface TranslationChunk {
  id: string;
  sourceDisplayText: string;
  sourceProcessingText: string;
  translationDisplayText: string;
  translationProcessingText: string;
  status: ChunkStatus;
  stageResults: Record<string, PipelineResult>;
  judgeResult: JudgeResult;
  coherenceResult?: CoherenceResult;
  translationLocked?: boolean;
  translationStale?: boolean;
  sourceEditable?: boolean;
  footnotes?: Footnote[];
  blobId?: string;
  blobOrder?: number;
  blobReferenceChunkIds?: string[];
  // Contatore ridondante di consumo reale, aggiornato ad ogni chiamata
  // riuscita: fonte robusta per il numero mostrato in UI, non dipende dal
  // collegamento coi log di dettaglio.
  totalInputTokens?: number;
  totalOutputTokens?: number;
  totalUsd?: number;
  totalDurationMs?: number;
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  cachedInputTokens?: number;
  cacheMissInputTokens?: number;
}

/** Pipeline overrides of the prompts' system texts (by id) and disabled parts. */
export interface PromptComposition {
  texts?: Record<string, string>;
  disabled?: string[];
}

/** Default wording of a system text and the placeholders it must keep. */
export interface SystemTextInfo {
  id: string;
  defaultText: string;
  required: string[];
}

/** One named piece of a request, as composed by the backend. */
export interface PromptPart {
  id: string;
  /** The editable system text the part is made from, if any. */
  textId?: string | null;
  message: 'system' | 'user';
  cacheable: boolean;
  text: string;
}

export interface PromptInfo {
  systemPrompt: string;
  userPrompt: string;
  /** The same request split into named parts, in sending order (previews only). */
  parts?: PromptPart[];
}

export interface ResponseInfo {
  kind: 'judge' | 'coherence';
  rawJson: string;
}

export type PromptTemplateContext = 'stage' | 'audit' | 'brief' | 'memory' | 'ocr' | 'system';
export type PromptTemplateWorkflow = 'translation' | 'transcription';

export interface PromptTemplate {
  id: string;
  name: string;
  prompt: string;
  context: PromptTemplateContext;
  workflow: PromptTemplateWorkflow;
  defaultModel?: string;
  defaultProvider?: string;
  createdAt: string;
}

export interface PipelineResult {
  content: string;
  status: 'idle' | 'processing' | 'completed' | 'error' | 'retrying';
  error?: string;
  tokenUsage?: TokenUsage;
  billedCharacters?: number;
  promptInfo?: PromptInfo;
  retryInfo?: { attempt: number; total: number; delayMs: number };
}

export interface JudgeResult extends PipelineResult {
  rating: QualityRating;
  issues: Issue[];
  // Self-verification list from the judge model (1-based sentence indices it scanned). Not displayed in UI.
  checkedSentenceIndices?: number[];
}

export interface Issue {
  type: 'glossary' | 'fluency' | 'accuracy' | 'grammar' | 'consistency';
  severity: 'low' | 'medium' | 'high';
  description: string;
  suggestedFix?: string;
  phrase?: string;
  sourcePhrase?: string;
  confidence?: number;
  resolved?: boolean;
  rejected?: boolean;
}

export interface CoherenceResult {
  status: 'idle' | 'processing' | 'completed' | 'error';
  issues: Issue[];
  error?: string;
  tokenUsage?: TokenUsage;
  promptInfo?: PromptInfo;
}

/**
 * One side of a work's languages: ISO 639-3 code, Glottolog variety of that
 * language and a free note (period, area, hand). Every field may be empty.
 */
export interface LanguageChoice {
  code: string | null;
  variety: string | null;
  note: string;
}

/** The languages of a translated work, owned by the work, not by its pipelines. */
export interface WorkLanguages {
  source: LanguageChoice;
  target: LanguageChoice;
}

export interface PipelineConfig {
  pipelineId: string;
  mode?: PipelineMode;
  stages: PipelineStageConfig[];
  judgePrompt: string;
  judgeModel: string;
  judgeProvider: ModelProvider;
  glossary: GlossaryEntry[];
  assignedGlossaryId?: string | null;
  fewShotExamples?: FewShotExample[];
  useChunking?: boolean;
  wordsPerChunk?: number;
  minWords?: number;
  maxWords?: number;
  headingAware?: boolean;
  carryTrailingShortBlocks?: boolean;
  documentFormat?: DocumentFormat;
  renderProfile?: DocumentRenderProfile;
  markdownAware?: boolean;
  experimentalImport?: ExperimentalImportMode | null;
  coherencePrompt?: string;
  reviewProviderOptions?: ProviderRuntimeConfig;
  /** Shared task context for LLM stages and quality checks. */
  workBrief?: string;
  /** Custom system texts of the prompts and parts switched off; absent = all defaults. */
  promptComposition?: PromptComposition;
  uiLanguage?: string;
  blobBudgetTokens?: number;
  blobOverlap?: number;
  chunkedWithContextWindow?: number;
  usePhraseMemory?: boolean;
  autoSearchPhraseMemory?: boolean;
  phraseMemorySimilarityThreshold?: number;
  phraseMemoryMaxResults?: number;
  // Runtime-only prompt context. Computed per invocation, never persisted.
  blobContext?: string;
  blobCurrentChunkId?: string;
  judgeRefineLoop?: boolean;
  judgeRefineLoopMaxIter?: number;
}

// ── Phrase Memory ────────────────────────────────────────────────────

export type EmbeddingModel = 'text-embedding-3-small' | 'text-embedding-3-large';

export type Workspace = {
  id: string;
  name: string;
  /** Preset-only for now; future custom identities need a distinct type. */
  iconKey: WorkspaceIconKey;
  description?: string;
  embeddingModel: EmbeddingModel;
  memoryExtractorProvider: ModelProvider;
  memoryExtractorModel: string;
  memoryExtractorPrompt: string;
  /** Assenti = valori di partenza del lavoro. */
  memoryExtractorOptions?: ProviderRuntimeConfig;
  /** Cascata OCR (#220): '' significa «nessun default a questo livello». */
  ocrDefaultProvider: ModelProvider | '';
  ocrDefaultModel: string;
  ocrDefaultPrompt: string;
  ocrOptions?: ProviderRuntimeConfig;
  /** La lettura automatica chiede le note come note a piè di pagina e le
   *  sposta nella scheda Note, lasciando il testo pulito. */
  ocrSeparateNotes: boolean;
  /** La ricerca dei riferimenti guarda anche le frasi degli altri workspace e
   *  delle traduzioni senza workspace (sempre della stessa coppia di lingue). */
  memorySearchAllWorkspaces: boolean;
  createdAt: string;
  /** Messo da parte: resta com'è, ma non compare fra quelli in cui si lavora. */
  archivedAt?: string;
};

export interface TextProvenance {
  projectId?: string;
  projectName?: string | null;
  chunkId?: string;
  chunkPosition?: number | null;
  workspaceId?: string | null;
  workspaceName?: string | null;
  sourceTitle?: string | null;
  sourceId?: string | null;
  sourceVersionId?: string | null;
  sourceVersionLabel?: string | null;
  approvedTranslationRevisionId?: string | null;
  sourceHash?: string;
  targetHash?: string;
  selection?: { exact: string; start: number | null; end: number | null };
}

export type PhraseMatch = {
  phraseMemoryId: string;
  sourcePhrase: string;
  targetPhrase: string;
  distance: number;
  confidence: number;
  /** Provenienza: workspace di casa (`null` = traduzione senza workspace),
   *  traduzione e frammento (`null` = frase importata). */
  workspaceId: string | null;
  projectId: string | null;
  chunkId: string | null;
  /** Codici ISO 639-3 delle due revisioni («und» = non indicata). */
  sourceLanguage: string;
  targetLanguage: string;
  /** Varietà Glottolog delle due revisioni, se indicata. */
  sourceLanguageVariety: string | null;
  targetLanguageVariety: string | null;
  provenance?: TextProvenance;
  embeddingModel?: string;
  dimensions?: number;
};

export type EmbeddingJobStatus =
  | { kind: 'idle' }
  | { kind: 'running'; chunkId: string | null; processed: number; total: number; estimatedCostUsd: number }
  | { kind: 'done'; totalPhrases: number }
  | { kind: 'error'; message: string };
