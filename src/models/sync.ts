import type { ModelProvider, ModelReasoningClass, ReasoningEffortLevel } from '../types';
import type { ModelEntry, ModelPricing, ProviderModelCatalog } from './entry';

/** Le due fonti di una sincronizzazione, come arrivano dal backend. */
export interface ModelSources {
  available: unknown;
  details: unknown;
}

export interface ModelCatalogUpdate {
  catalog: ProviderModelCatalog;
  added: string[];
  removed: string[];
  /** Offerti dal provider ma non ancora descritti da models.dev. */
  undescribed: string[];
}

const EFFORT_LEVELS: readonly ReasoningEffortLevel[] = ['none', 'low', 'medium', 'high', 'xhigh', 'max'];

/** Famiglie di modelli generali; il resto dell'elenco OpenAI è audio, immagini, misure… */
const OPENAI_GENERAL_MODEL = /^(gpt-\d|o\d)/;
/** Varianti per un solo mestiere: models.dev non le distingue in modo affidabile. */
const OPENAI_SPECIALISED_MODEL = /-(audio|chat-latest|codex|cyber|deep-research|healthcare|image|instruct|realtime|search|transcribe|tts)\b/;
/** Copie datate e alias: lo stesso modello comparirebbe due volte. */
const DATED_COPY = /-(\d{4}-\d{2}-\d{2}|\d{4})$/;
const OPENAI_ALIASES: ReadonlySet<string> = new Set(['gpt-5.6']);

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function positiveNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined;
}

function price(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

function isoDate(value: unknown): string | undefined {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : undefined;
}

function isGeneralModel(id: string): boolean {
  return OPENAI_GENERAL_MODEL.test(id)
    && !OPENAI_SPECIALISED_MODEL.test(id)
    && !DATED_COPY.test(id)
    && !OPENAI_ALIASES.has(id);
}

function readPricing(cost: unknown): ModelPricing | undefined {
  if (!isObject(cost)) return undefined;
  const input = price(cost.input);
  const output = price(cost.output);
  if (input === undefined || output === undefined) return undefined;
  const cached = price(cost.cache_read);
  return {
    input,
    output,
    ...(cached !== undefined && input > 0 ? { cachedInputRatio: Number((cached / input).toFixed(4)) } : {}),
  };
}

function readEfforts(options: unknown): ReasoningEffortLevel[] {
  const declared = (Array.isArray(options) ? options : [])
    .filter((option) => isObject(option) && option.type === 'effort')
    .flatMap((option) => strings((option as JsonObject).values));
  return EFFORT_LEVELS.filter((level) => declared.includes(level));
}

function reasoningClass(reasons: boolean, efforts: ReasoningEffortLevel[]): ModelReasoningClass {
  if (!reasons) return 'non_reasoning';
  return efforts.includes('none') ? 'optional' : 'reasoning';
}

/** Una voce di models.dev, o `null` se manca ciò che serve per usare il modello. */
function describeModel(provider: ModelProvider, id: string, detail: unknown, shutdownDate: string | undefined): ModelEntry | null {
  if (!isObject(detail) || detail.type !== undefined) return null;
  const modalities = isObject(detail.modalities) ? detail.modalities : {};
  const contextWindow = positiveNumber(isObject(detail.limit) ? detail.limit.context : undefined);
  const outputs = strings(modalities.output);
  if (!contextWindow || typeof detail.reasoning !== 'boolean' || outputs.length !== 1 || outputs[0] !== 'text') return null;
  const efforts = detail.reasoning ? readEfforts(detail.reasoning_options) : [];
  const pricing = readPricing(detail.cost);
  return {
    id,
    provider,
    status: detail.status === 'alpha' || detail.status === 'beta' ? 'preview' : 'stable',
    reasoning: reasoningClass(detail.reasoning, efforts),
    reasoningEfforts: efforts,
    supportsTemperature: detail.temperature === true,
    contextWindow,
    ...(pricing ? { pricing } : {}),
    ...(shutdownDate ? { shutdownDate } : {}),
    description: typeof detail.description === 'string' ? detail.description : '',
    supportsVision: strings(modalities.input).includes('image'),
  };
}

function keepOffered(entry: ModelEntry | undefined, shutdownDate: string | undefined): ModelEntry | null {
  if (!entry) return null;
  return { ...entry, status: entry.status === 'unavailable' ? 'stable' : entry.status, shutdownDate };
}

/**
 * Unisce la disponibilità dichiarata da OpenAI ai dati di models.dev. I modelli
 * spariti restano come non disponibili: configurazioni e storico li citano.
 */
export function buildOpenAiCatalogUpdate(
  sources: ModelSources,
  current: ModelEntry[],
  syncedAt: string,
): ModelCatalogUpdate {
  if (!Array.isArray(sources.available) || !isObject(sources.details)) {
    throw new Error('Unexpected model source format');
  }
  const details = sources.details;
  const today = syncedAt.slice(0, 10);
  const offered = sources.available
    .filter(isObject)
    .flatMap((item) => typeof item.id === 'string' ? [{ id: item.id, shutdownDate: isoDate(item.shutdown_date) }] : [])
    .filter(({ id, shutdownDate }) => isGeneralModel(id) && (!shutdownDate || shutdownDate > today));
  // Un modello già noto e ancora offerto resta com'era se models.dev non lo
  // descrive più: la disponibilità la decide OpenAI.
  const known = new Map(current.map((entry) => [entry.id, entry]));
  const described = offered.map(({ id, shutdownDate }) => ({
    id,
    entry: describeModel('openai', id, details[id], shutdownDate) ?? keepOffered(known.get(id), shutdownDate),
  }));
  const models = described.flatMap(({ entry }) => entry ? [entry] : []);
  if (models.length === 0) throw new Error('No usable model in the sources');

  const offeredIds = new Set(models.map((entry) => entry.id));
  const previous = new Set(current.filter((entry) => entry.status !== 'unavailable').map((entry) => entry.id));
  const retired = current
    .filter((entry) => !offeredIds.has(entry.id))
    .map((entry) => ({ ...entry, status: 'unavailable' as const }));
  return {
    catalog: { syncedAt, models: [...models, ...retired] },
    added: models.filter((entry) => !previous.has(entry.id)).map((entry) => entry.id),
    removed: retired.filter((entry) => previous.has(entry.id)).map((entry) => entry.id),
    undescribed: described.filter(({ entry }) => entry === null).map(({ id }) => id),
  };
}

function isModelEntry(provider: ModelProvider, value: unknown): value is ModelEntry {
  return isObject(value)
    && value.provider === provider
    && typeof value.id === 'string'
    && typeof value.description === 'string'
    && positiveNumber(value.contextWindow) !== undefined
    && ['stable', 'preview', 'unavailable'].includes(value.status as string)
    && ['reasoning', 'non_reasoning', 'optional'].includes(value.reasoning as string)
    && (value.reasoningEfforts === undefined || Array.isArray(value.reasoningEfforts))
    && (value.pricing === undefined
      || (isObject(value.pricing) && price(value.pricing.input) !== undefined && price(value.pricing.output) !== undefined));
}

/** Legge un elenco incluso o salvato; un formato inatteso è un errore. */
export function parseModelCatalog(provider: ModelProvider, value: unknown): ProviderModelCatalog {
  if (!isObject(value) || typeof value.syncedAt !== 'string' || !Array.isArray(value.models)
    || !value.models.every((entry) => isModelEntry(provider, entry))) {
    throw new Error(`Invalid ${provider} model catalog`);
  }
  return { syncedAt: value.syncedAt, models: value.models };
}
