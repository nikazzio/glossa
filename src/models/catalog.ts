import type {
  ModelProvider,
  ModelReasoningClass,
  ModelStatus,
  PipelineStageConfig,
} from '../types';
import { useModelCatalogStore } from '../stores/modelCatalogStore';
import { useModelSelectionStore } from '../stores/modelSelectionStore';
import { byGeneration, byPrice } from './order';
import { isSyncedProvider, type ModelEntry, type ModelPricing, type ModelUseCase } from './entry';

export type { ModelEntry, ModelPricing, ModelUseCase } from './entry';
export type ModelUseCaseFit = 'preferred' | 'discouraged' | 'neutral';

// Providers shown in settings (API-key management). DeepL needs its own key,
// so it belongs here even though it is not an LLM.
export const MODEL_PROVIDER_ORDER: ModelProvider[] = [
  'gemini',
  'openai',
  'anthropic',
  'deepseek',
  'deepl',
  'ollama',
];

// LLM-only providers for model/judge/extractor pickers. Excludes 'deepl':
// those code paths assume a model list, preflight, and judge/coherence calls,
// and the backend get_provider() does not support DeepL as an LLM.
/** Nome del servizio come lo mostra l'interfaccia. */
export const PROVIDER_LABELS: Record<ModelProvider, string> = {
  gemini: 'Gemini',
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  deepseek: 'DeepSeek',
  deepl: 'DeepL',
  ollama: 'Ollama',
  custom: 'Custom',
};

/** Etichetta di un servizio letto da un log: il nome noto, altrimenti l'id. */
export function providerLabel(provider: string): string {
  return (PROVIDER_LABELS as Record<string, string>)[provider] ?? provider;
}

export const LLM_PROVIDER_ORDER: ModelProvider[] = MODEL_PROVIDER_ORDER.filter(
  (provider) => provider !== 'deepl',
);

/** Le voci in uso: quelle sincronizzate, altrimenti quelle incluse nell'app. */
function catalogEntries(): ModelEntry[] {
  return useModelCatalogStore.getState().entries;
}

export function getModelEntry(provider: ModelProvider, modelId: string): ModelEntry | undefined {
  return catalogEntries().find((e) => e.provider === provider && e.id === modelId);
}

/** Prezzo di listino per chiave «provider/modello», com'è nei log. */
export function getListPricing(key: string): ModelPricing | undefined {
  return catalogEntries().find((e) => `${e.provider}/${e.id}` === key)?.pricing;
}

/** Non più offerto: sparito dall'elenco, oppure arrivato alla data di chiusura
 *  prima di una nuova sincronizzazione. */
export function isEntryUnavailable(entry: ModelEntry): boolean {
  return entry.status === 'unavailable'
    || (entry.shutdownDate !== undefined && entry.shutdownDate <= new Date().toISOString().slice(0, 10));
}

/** I modelli che il provider offre, dalla generazione più recente e poi dal meno
 *  caro. Quelli non più disponibili restano nel catalogo solo per leggere nomi e
 *  prezzi delle configurazioni e dello storico. */
export function getOfferedEntries(provider: ModelProvider): ModelEntry[] {
  return catalogEntries()
    .filter((entry) => entry.provider === provider && !isEntryUnavailable(entry))
    .sort(byGeneration);
}

/** I modelli attivati nelle Impostazioni, nello stesso ordine. Se quelli
 *  attivati sono spariti tutti vale il meno caro: una scelta non è mai vuota. */
function getEnabledEntries(provider: ModelProvider): ModelEntry[] {
  const offered = getOfferedEntries(provider);
  const chosen = useModelSelectionStore.getState().enabled[provider];
  if (!chosen) return offered;
  const enabled = offered.filter((entry) => chosen.includes(entry.id));
  return enabled.length > 0 ? enabled : [...offered].sort(byPrice).slice(0, 1);
}

export function getEnabledModelIds(provider: ModelProvider): string[] {
  return getEnabledEntries(provider).map((entry) => entry.id);
}

export function getKnownModelIds(provider: ModelProvider): string[] {
  return getOfferedEntries(provider).map((entry) => entry.id);
}

export function getModelStatus(provider: ModelProvider, modelId: string): ModelStatus | undefined {
  return getModelEntry(provider, modelId)?.status;
}

/** Un modello configurato che il servizio non offre più. Solo dove l'elenco si
 *  sincronizza un modello assente è una notizia: altrove l'elenco è parziale. */
export function isModelUnavailable(provider: ModelProvider, modelId: string): boolean {
  if (!modelId) return false;
  const entry = getModelEntry(provider, modelId);
  return entry ? isEntryUnavailable(entry) : isSyncedProvider(provider);
}

function getModelReasoning(provider: ModelProvider, modelId: string): ModelReasoningClass | undefined {
  return getModelEntry(provider, modelId)?.reasoning;
}

export function getResolvedModelReasoning(
  provider: ModelProvider,
  modelId: string,
): ModelReasoningClass | undefined {
  return getModelReasoning(provider, modelId) ?? inferReasoningFromModelId(provider, modelId);
}

export function getModelUseCaseFit(
  provider: ModelProvider,
  modelId: string,
  useCase: ModelUseCase,
): ModelUseCaseFit | undefined {
  const entry = getModelEntry(provider, modelId);
  if (!entry) return undefined;
  if (entry.preferredFor?.includes(useCase)) return 'preferred';
  if (entry.discouragedFor?.includes(useCase)) return 'discouraged';
  return 'neutral';
}

export function getSelectableModelIds(
  provider: ModelProvider,
  ollamaModels?: string[],
): string[] {
  return provider === 'ollama' ? (ollamaModels ?? []) : getEnabledModelIds(provider);
}

/** Same as `getSelectableModelIds`, filtered to models that accept an image
 *  in the request (#220). Ollama models pass through unfiltered: the list is
 *  fetched live from the local install, capability isn't declarable there —
 *  the choice is the user's. */
export function getVisionCapableModelIds(
  provider: ModelProvider,
  ollamaModels?: string[],
): string[] {
  if (provider === 'ollama') return ollamaModels ?? [];
  return getEnabledEntries(provider)
    .filter((entry) => entry.supportsVision)
    .map((entry) => entry.id);
}

/** Il modello proposto quando si passa a un servizio: il meno caro fra quelli attivati. */
export function getDefaultModelId(
  provider: ModelProvider,
  ollamaModels?: string[],
  options?: { visionOnly?: boolean },
): string {
  if (provider === 'ollama') return ollamaModels?.[0] ?? '';
  const cheapest = getEnabledEntries(provider)
    .filter((entry) => !options?.visionOnly || entry.supportsVision)
    .sort(byPrice)[0];
  return cheapest?.id ?? '';
}

/** Whether a provider can serve OCR at all (#220): Ollama always can (the
 *  user installs what they want), the others only if at least one enabled
 *  model reads images. A provider that cannot is shown disabled
 *  in the OCR picker instead of leading to a call that fails. */
export function providerSupportsVision(provider: ModelProvider, ollamaModels?: string[]): boolean {
  if (provider === 'ollama') return true;
  return getVisionCapableModelIds(provider, ollamaModels).length > 0;
}

/** Ensures a stage's currently-selected model stays in its option list even if filtered out (e.g. no longer available). */
export function ensureModelInList(options: string[], currentModel: string): string[] {
  return !currentModel || options.includes(currentModel) ? options : [...options, currentModel];
}

function inferReasoningFromModelId(
  provider: ModelProvider,
  modelId: string,
): ModelReasoningClass | undefined {
  const normalized = modelId.toLowerCase();
  if (provider === 'anthropic') {
    if (normalized.includes('haiku') || normalized.includes('sonnet') || normalized.includes('opus')) return 'optional';
  }
  if (provider === 'gemini') {
    if (normalized.includes('flash-lite') || normalized.includes('2.0-flash-lite')) return 'non_reasoning';
    if (normalized.includes('flash') || normalized.includes('pro')) return 'optional';
  }
  if (provider === 'deepseek') {
    if (normalized.includes('reasoner')) return 'reasoning';
    if (normalized.includes('chat')) return 'non_reasoning';
    if (normalized.includes('v4-flash') || normalized.includes('v4-pro')) return 'optional';
  }
  return undefined;
}

const OLLAMA_BLOB_FALLBACK = 4_096;
const BLOB_CONTEXT_RATIO = 0.5;
const BLOB_CONTEXT_MAX = 32_000;

/**
 * Derives the blob token budget from the first enabled stage's model.
 * Returns the budget and the model ID used as the basis.
 * Caps at BLOB_CONTEXT_MAX to keep prompts practical even on 1M-token models.
 */
export function calculateBlobBudget(stages: PipelineStageConfig[]): { budget: number; modelId: string } {
  const firstEnabled = stages.find((s) => s.enabled);
  if (!firstEnabled) return { budget: OLLAMA_BLOB_FALLBACK, modelId: '' };
  if (firstEnabled.provider === 'ollama') {
    const numCtx = firstEnabled.providerOptions?.ollama?.numCtx;
    const budget = numCtx
      ? Math.min(Math.floor(numCtx * BLOB_CONTEXT_RATIO), BLOB_CONTEXT_MAX)
      : OLLAMA_BLOB_FALLBACK;
    return { budget, modelId: firstEnabled.model };
  }
  const entry = getModelEntry(firstEnabled.provider, firstEnabled.model);
  if (!entry) return { budget: OLLAMA_BLOB_FALLBACK, modelId: firstEnabled.model };
  return {
    budget: Math.min(Math.floor(entry.contextWindow * BLOB_CONTEXT_RATIO), BLOB_CONTEXT_MAX),
    modelId: firstEnabled.model,
  };
}

/** Returns the context window for a model, or a conservative Ollama fallback. */
export function getContextWindow(provider: ModelProvider, model: string): number {
  if (provider === 'ollama') return OLLAMA_BLOB_FALLBACK * 2;
  return getModelEntry(provider, model)?.contextWindow ?? OLLAMA_BLOB_FALLBACK * 2;
}

/** Returns model IDs that are product-known but lack a pricing entry (excluding ollama). */
export function getMissingPricingModels(
  modelOptions: Partial<Record<ModelProvider, string[]>>,
): string[] {
  const missing: string[] = [];
  for (const [provider, models] of Object.entries(modelOptions)) {
    if (provider === 'ollama') continue;
    for (const modelId of models ?? []) {
      const entry = getModelEntry(provider as ModelProvider, modelId);
      if (!entry || !entry.pricing) {
        missing.push(`${provider}/${modelId}`);
      }
    }
  }
  return missing;
}
