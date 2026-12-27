import type { OllamaConfig, ProviderRuntimeConfig } from '../types';

export function defaultOllamaConfig(): OllamaConfig {
  return {
    temperature: 0.1,
    topP: 1,
    seed: null,
    keepAlive: '15m',
    think: false,
    numCtx: 8192,
    numPredict: null,
    useAdvancedOptions: false,
    advancedOptions: {},
  };
}

/** Opzioni salvate nel database; illeggibili o assenti = valori di partenza. */
export function parseProviderOptions(value: string | null | undefined): ProviderRuntimeConfig | undefined {
  if (!value) return undefined;
  try {
    const parsed: unknown = JSON.parse(value);
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? parsed as ProviderRuntimeConfig
      : undefined;
  } catch {
    return undefined;
  }
}

export function serializeProviderOptions(options: ProviderRuntimeConfig | undefined): string | null {
  return options ? JSON.stringify(options) : null;
}
