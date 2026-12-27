import type { ModelProvider, ProviderRuntimeConfig, ReasoningEffortLevel } from '../types';
import { resolveOpenAiTuning, type ModelTask } from './callOptions';
import { getResolvedModelReasoning } from './catalog';

/** Budget di ragionamento Gemini per ogni livello; `-1` = dinamico. */
const GEMINI_THINKING_BUDGET: Record<ReasoningEffortLevel, number> = {
  none: 0,
  low: 1024,
  medium: 8192,
  high: -1,
  xhigh: -1,
  max: -1,
};
const GEMINI_LOW_BUDGET_MAX = 1024;

const REASONING_EFFORTS: ReasoningEffortLevel[] = ['low', 'medium', 'high', 'xhigh'];
const TEMPERATURE_PROVIDERS: ReadonlySet<ModelProvider> = new Set(['anthropic', 'gemini', 'deepseek']);
const ANTHROPIC_TEMPERATURE_MAX = 1;
const DEFAULT_TEMPERATURE_MAX = 2;

/** Taratura di una chiamata a un modello (fase o giudizio): un solo posto per
 *  le regole che prima vivevano in copia nella scheda fase e in quella audit. */
export interface ModelTuning {
  /** Livelli che si possono scegliere; vuoto = nessun controllo. */
  efforts: ReasoningEffortLevel[];
  reasoningEffort: ReasoningEffortLevel;
  supportsTemperature: boolean;
  temperatureMax: number;
  /** Perché la temperatura è spenta: il modello non la accetta mai, oppure non
   *  la accetta mentre ragiona. */
  temperatureBlock?: 'reasoning' | 'model' | 'unknownLevels';
  /** `undefined` = non inviata. */
  temperature: number | undefined;
}

function readReasoningEffort(
  provider: ModelProvider,
  options: ProviderRuntimeConfig | undefined,
  resolved: ReturnType<typeof getResolvedModelReasoning>,
): ReasoningEffortLevel {
  const fallback: ReasoningEffortLevel = resolved === 'optional' ? 'none' : 'medium';
  if (provider === 'deepseek') return options?.deepseek?.reasoningEffort ?? fallback;
  if (provider !== 'gemini') return fallback;
  const budget = options?.gemini?.thinkingBudget;
  if (budget == null) return fallback;
  if (budget === 0) return resolved === 'reasoning' ? fallback : 'none';
  if (budget < 0) return 'high';
  return budget <= GEMINI_LOW_BUDGET_MAX ? 'low' : 'medium';
}

function readTemperature(provider: ModelProvider, options: ProviderRuntimeConfig | undefined): number | undefined {
  if (provider === 'anthropic') return options?.anthropic?.temperature;
  if (provider === 'deepseek') return options?.deepseek?.temperature;
  if (provider === 'gemini') return options?.gemini?.temperature;
  return undefined;
}

function selectableEfforts(
  provider: ModelProvider,
  resolved: ReturnType<typeof getResolvedModelReasoning>,
): ReasoningEffortLevel[] {
  if (provider === 'ollama' || resolved === undefined || resolved === 'non_reasoning') return [];
  return resolved === 'optional' ? ['none', ...REASONING_EFFORTS] : REASONING_EFFORTS;
}

export function getModelTuning(
  provider: ModelProvider,
  model: string,
  options: ProviderRuntimeConfig | undefined,
  task: ModelTask,
): ModelTuning {
  if (provider === 'openai') {
    const { efforts, effort, temperature, temperatureBlock } = resolveOpenAiTuning(model, options, task);
    return {
      efforts,
      reasoningEffort: effort ?? 'none',
      supportsTemperature: true,
      temperatureMax: DEFAULT_TEMPERATURE_MAX,
      temperatureBlock,
      temperature,
    };
  }
  const resolved = getResolvedModelReasoning(provider, model);
  const reasoningEffort = readReasoningEffort(provider, options, resolved);
  return {
    efforts: selectableEfforts(provider, resolved),
    reasoningEffort,
    supportsTemperature: TEMPERATURE_PROVIDERS.has(provider),
    temperatureMax: provider === 'anthropic' ? ANTHROPIC_TEMPERATURE_MAX : DEFAULT_TEMPERATURE_MAX,
    temperatureBlock:
      provider === 'deepseek' && resolved !== 'non_reasoning' && reasoningEffort !== 'none' ? 'reasoning' : undefined,
    temperature: readTemperature(provider, options),
  };
}

export function withReasoningEffort(
  provider: ModelProvider,
  options: ProviderRuntimeConfig | undefined,
  effort: ReasoningEffortLevel,
): ProviderRuntimeConfig {
  const opts = options ?? {};
  if (provider === 'openai') return { ...opts, openai: { ...opts.openai, reasoningEffort: effort } };
  if (provider === 'deepseek') return { ...opts, deepseek: { ...opts.deepseek, reasoningEffort: effort } };
  if (provider === 'gemini') return { ...opts, gemini: { ...opts.gemini, thinkingBudget: GEMINI_THINKING_BUDGET[effort] } };
  return opts;
}

export function withTemperature(
  provider: ModelProvider,
  options: ProviderRuntimeConfig | undefined,
  temperature: number | undefined,
): ProviderRuntimeConfig {
  const opts = options ?? {};
  if (provider === 'anthropic') return { ...opts, anthropic: { ...opts.anthropic, temperature } };
  if (provider === 'openai') return { ...opts, openai: { ...opts.openai, temperature } };
  if (provider === 'deepseek') return { ...opts, deepseek: { ...opts.deepseek, temperature } };
  if (provider === 'gemini') return { ...opts, gemini: { ...opts.gemini, temperature } };
  return opts;
}

/** Cambiando modello il livello scelto torna a quello di partenza. Per OpenAI
 *  resta: i livelli sono dichiarati per modello e uno non ammesso si corregge da sé. */
export function withoutReasoningEffort(
  provider: ModelProvider,
  options: ProviderRuntimeConfig | undefined,
): ProviderRuntimeConfig {
  const opts = options ?? {};
  if (provider === 'deepseek') return { ...opts, deepseek: { ...opts.deepseek, reasoningEffort: undefined } };
  if (provider === 'gemini') return { ...opts, gemini: { ...opts.gemini, thinkingBudget: undefined } };
  return opts;
}
