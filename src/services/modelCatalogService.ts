import { invoke } from '@tauri-apps/api/core';
import { OPENAI_CATALOG } from '../models/bundled';
import { buildOpenAiCatalogUpdate, parseModelCatalog, type ModelCatalogUpdate, type ModelSources } from '../models/sync';
import { useModelCatalogStore } from '../stores/modelCatalogStore';
import { errorMessage, logger } from '../utils/logger';

/** Mette in uso l'elenco sincronizzato. Se manca o non si legge, resta quello incluso. */
export async function loadSavedModelCatalog(): Promise<void> {
  try {
    const saved = await invoke<Record<string, string> | null>('model_catalog_read_saved');
    if (!saved?.openai) return;
    const catalog = parseModelCatalog('openai', JSON.parse(saved.openai));
    // Una versione nuova dell'app può includere un elenco più recente di quello salvato.
    if (Date.parse(catalog.syncedAt) < Date.parse(OPENAI_CATALOG.syncedAt)) return;
    useModelCatalogStore.getState().replaceProvider('openai', catalog);
  } catch (error: unknown) {
    logger.warn('models.saved_catalog_unavailable', { message: errorMessage(error) });
  }
}

/** Rilegge le fonti e sostituisce l'elenco; se un passo fallisce resta quello in uso. */
export async function syncOpenAiModels(): Promise<ModelCatalogUpdate> {
  const sources = await invoke<ModelSources>('model_catalog_fetch_sources', { provider: 'openai' });
  const current = useModelCatalogStore.getState().entries.filter((entry) => entry.provider === 'openai');
  const update = buildOpenAiCatalogUpdate(sources, current, new Date().toISOString());
  await invoke('model_catalog_save', { provider: 'openai', catalog: JSON.stringify(update.catalog) });
  useModelCatalogStore.getState().replaceProvider('openai', update.catalog);
  return update;
}
