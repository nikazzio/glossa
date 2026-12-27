import type {
  ModelProvider,
  ModelReasoningClass,
  ModelStatus,
  ReasoningEffortLevel,
  StageRole,
} from '../types';

export type ModelUseCase = StageRole | 'judge' | 'coherence';

/** USD per 1M tokens. */
export interface ModelPricing {
  input: number;
  output: number;
  /** Prezzo dei token letti dalla cache come frazione di `input` (0.1 = un
   *  decimo). Solo dove il listino è noto: senza, la stima non applica sconti. */
  cachedInputRatio?: number;
}

export interface ModelEntry {
  id: string;
  provider: ModelProvider;
  status: ModelStatus;
  reasoning: ModelReasoningClass;
  /** Livelli ammessi, dichiarati solo dagli elenchi sincronizzati. */
  reasoningEfforts?: ReasoningEffortLevel[];
  /** La temperatura è ammessa, almeno a ragionamento spento. */
  supportsTemperature?: boolean;
  contextWindow: number; // tokens
  /** Massimo di token in uscita, ragionamento compreso. */
  outputLimit?: number;
  /** Assente = prezzo non dichiarato dalla fonte. */
  pricing?: ModelPricing;
  /** Data di chiusura dichiarata dal provider (AAAA-MM-GG). */
  shutdownDate?: string;
  preferredFor?: ModelUseCase[];
  discouragedFor?: ModelUseCase[];
  description: string;
  /** Whether the model accepts an image in the request at all (#220). A model
   *  without this flag never shows up in the OCR picker. */
  supportsVision?: boolean;
}

/** I servizi con un elenco sincronizzabile. */
export const SYNCED_PROVIDERS = ['openai', 'anthropic', 'gemini', 'deepseek'] as const;
export type SyncedProvider = (typeof SYNCED_PROVIDERS)[number];

export function isSyncedProvider(provider: ModelProvider): provider is SyncedProvider {
  return (SYNCED_PROVIDERS as readonly ModelProvider[]).includes(provider);
}

/** Elenco di un provider, nel formato incluso nell'app e in quello salvato. */
export interface ProviderModelCatalog {
  /** Istante ISO in cui sono state lette le fonti. */
  syncedAt: string;
  models: ModelEntry[];
}
