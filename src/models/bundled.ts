import anthropicCatalog from './data/anthropic.json';
import deepseekCatalog from './data/deepseek.json';
import geminiCatalog from './data/gemini.json';
import openaiCatalog from './data/openai.json';
import { parseModelCatalog } from './sync';
import type { ModelEntry, ProviderModelCatalog, SyncedProvider } from './entry';

/** Elenchi inclusi nell'app: ognuno vale finché non se ne sincronizza uno. */
export const BUNDLED_CATALOGS: Record<SyncedProvider, ProviderModelCatalog> = {
  openai: parseModelCatalog('openai', openaiCatalog),
  anthropic: parseModelCatalog('anthropic', anthropicCatalog),
  gemini: parseModelCatalog('gemini', geminiCatalog),
  deepseek: parseModelCatalog('deepseek', deepseekCatalog),
};

export const BUNDLED_MODELS: ModelEntry[] = Object.values(BUNDLED_CATALOGS).flatMap((catalog) => catalog.models);
