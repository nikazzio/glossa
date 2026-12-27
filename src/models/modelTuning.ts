import type { ModelProvider, ProviderRuntimeConfig, ReasoningEffortLevel } from '../types';
import { resolveCallTuning, type CallTuning, type ModelTask } from './callOptions';
import { isSyncedProvider } from './entry';

const ANTHROPIC_TEMPERATURE_MAX = 1;
const DEFAULT_TEMPERATURE_MAX = 2;

/** I controlli di una chiamata a un modello, con gli stessi valori che partono. */
export interface ModelTuning {
  /** Livelli che si possono scegliere; vuoto = nessun controllo. */
  efforts: ReasoningEffortLevel[];
  reasoningEffort: ReasoningEffortLevel;
  supportsTemperature: boolean;
  temperatureMax: number;
  /** Perché la temperatura è spenta. */
  temperatureBlock?: CallTuning['temperatureBlock'];
  /** `undefined` = non inviata. */
  temperature: number | undefined;
}

export function getModelTuning(
  provider: ModelProvider,
  model: string,
  options: ProviderRuntimeConfig | undefined,
  task: ModelTask,
): ModelTuning {
  if (!isSyncedProvider(provider)) {
    return {
      efforts: [], reasoningEffort: 'none', supportsTemperature: false,
      temperatureMax: DEFAULT_TEMPERATURE_MAX, temperature: undefined,
    };
  }
  const { efforts, effort, temperature, temperatureBlock } = resolveCallTuning(provider, model, options, task);
  return {
    efforts,
    reasoningEffort: effort ?? 'none',
    supportsTemperature: true,
    temperatureMax: provider === 'anthropic' ? ANTHROPIC_TEMPERATURE_MAX : DEFAULT_TEMPERATURE_MAX,
    temperatureBlock,
    temperature,
  };
}

export function withReasoningEffort(
  provider: ModelProvider,
  options: ProviderRuntimeConfig | undefined,
  reasoningEffort: ReasoningEffortLevel,
): ProviderRuntimeConfig {
  return isSyncedProvider(provider)
    ? { ...options, [provider]: { ...options?.[provider], reasoningEffort } }
    : options ?? {};
}

export function withTemperature(
  provider: ModelProvider,
  options: ProviderRuntimeConfig | undefined,
  temperature: number | undefined,
): ProviderRuntimeConfig {
  return isSyncedProvider(provider)
    ? { ...options, [provider]: { ...options?.[provider], temperature } }
    : options ?? {};
}
