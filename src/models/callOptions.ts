import type { ModelProvider, ProviderRuntimeConfig, ReasoningEffortLevel, StageRole } from '../types';
import { getModelEntry } from './catalog';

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

export interface OpenAiCallTuning {
  /** Livelli ammessi dal modello, dal più basso; vuoto se non ragiona. */
  efforts: ReasoningEffortLevel[];
  effort: ReasoningEffortLevel | undefined;
  /** `undefined` quando il modello o il livello non accettano la temperatura. */
  temperature: number | undefined;
  /** Perché la temperatura non si può usare; assente quando si può. */
  temperatureBlock?: 'reasoning' | 'model' | 'unknownLevels';
}

/**
 * I parametri che una chiamata a OpenAI usa davvero: gli stessi mostrati
 * dall'interfaccia. Un livello che il modello non ammette diventa il più basso
 * ammesso. Di un modello sconosciuto non si dichiara nulla: decide il servizio.
 */
export function resolveOpenAiTuning(
  model: string,
  options: ProviderRuntimeConfig | undefined,
  task: ModelTask,
): OpenAiCallTuning {
  const entry = getModelEntry('openai', model);
  const efforts = entry?.reasoningEfforts ?? [];
  const wanted = options?.openai?.reasoningEffort ?? DEFAULT_EFFORT[task];
  const effort = efforts.includes(wanted) ? wanted : efforts[0];
  if (!entry?.supportsTemperature) return { efforts, effort, temperature: undefined, temperatureBlock: 'model' };
  if (efforts.length === 0 && entry.reasoning !== 'non_reasoning') {
    return { efforts, effort, temperature: undefined, temperatureBlock: 'unknownLevels' };
  }
  if (effort !== undefined && effort !== 'none') {
    return { efforts, effort, temperature: undefined, temperatureBlock: 'reasoning' };
  }
  return { efforts, effort, temperature: options?.openai?.temperature ?? DEFAULT_TEMPERATURE };
}

/** Le opzioni da inviare, coi valori di partenza resi espliciti. */
export function resolveCallOptions(
  provider: ModelProvider,
  model: string,
  options: ProviderRuntimeConfig | undefined,
  task: ModelTask,
): ProviderRuntimeConfig | undefined {
  if (provider !== 'openai') return options;
  const { effort, temperature } = resolveOpenAiTuning(model, options, task);
  return { ...options, openai: { ...options?.openai, reasoningEffort: effort, temperature } };
}
