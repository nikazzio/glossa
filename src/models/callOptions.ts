import type { ModelProvider, ProviderRuntimeConfig, ReasoningEffortLevel, StageRole } from '../types';
import { getModelEntry } from './catalog';
import { isSyncedProvider, type SyncedProvider } from './entry';

/** Il lavoro per cui si chiama un modello: decide i valori di partenza. */
export type ModelTask = StageRole | 'audit' | 'ocr' | 'memory' | 'prompt-refinement';

const DEFAULT_EFFORT: Record<ModelTask, ReasoningEffortLevel> = {
  translation: 'low',
  refine: 'low',
  format: 'none',
  'deepl-translation': 'none',
  audit: 'medium',
  ocr: 'low',
  memory: 'low',
  'prompt-refinement': 'low',
};
const DEFAULT_TEMPERATURE = 0;

export interface CallTuning {
  /** Livelli ammessi dal modello, dal più basso; vuoto se non ragiona. */
  efforts: ReasoningEffortLevel[];
  effort: ReasoningEffortLevel | undefined;
  /** `undefined` = non inviata: non ammessa, oppure lasciata al servizio. */
  temperature: number | undefined;
  /** Perché la temperatura non si può usare; assente quando si può. */
  temperatureBlock?: 'reasoning' | 'model' | 'unknownLevels';
}

/**
 * I parametri che una chiamata usa davvero: gli stessi mostrati
 * dall'interfaccia. Un livello che il modello non ammette diventa il più basso
 * ammesso. Di un modello sconosciuto non si dichiara nulla: decide il servizio.
 */
export function resolveCallTuning(
  provider: SyncedProvider,
  model: string,
  options: ProviderRuntimeConfig | undefined,
  task: ModelTask,
): CallTuning {
  const entry = getModelEntry(provider, model);
  const saved = options?.[provider];
  const efforts = entry?.reasoningEfforts ?? [];
  const wanted = saved?.reasoningEffort ?? DEFAULT_EFFORT[task];
  const effort = efforts.includes(wanted) ? wanted : efforts[0];
  if (!entry?.supportsTemperature) return { efforts, effort, temperature: undefined, temperatureBlock: 'model' };
  if (efforts.length === 0 && entry.reasoning !== 'non_reasoning') {
    return { efforts, effort, temperature: undefined, temperatureBlock: 'unknownLevels' };
  }
  // Gemini accetta la temperatura anche mentre ragiona.
  if (provider !== 'gemini' && effort !== undefined && effort !== 'none') {
    return { efforts, effort, temperature: undefined, temperatureBlock: 'reasoning' };
  }
  return { efforts, effort, temperature: saved?.temperature ?? (provider === 'openai' ? DEFAULT_TEMPERATURE : undefined) };
}

/** Le opzioni da inviare, coi valori di partenza resi espliciti. */
export function resolveCallOptions(
  provider: ModelProvider,
  model: string,
  options: ProviderRuntimeConfig | undefined,
  task: ModelTask,
): ProviderRuntimeConfig | undefined {
  if (!isSyncedProvider(provider)) return options;
  const { effort, temperature } = resolveCallTuning(provider, model, options, task);
  // Senza un limite dichiarato Anthropic e DeepSeek ne usano uno più basso del massimo.
  const limit = provider === 'anthropic' || provider === 'deepseek'
    ? { maxOutputTokens: getModelEntry(provider, model)?.outputLimit }
    : {};
  return { ...options, [provider]: { ...options?.[provider], reasoningEffort: effort, temperature, ...limit } };
}
