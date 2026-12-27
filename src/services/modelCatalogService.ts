import { invoke } from '@tauri-apps/api/core';
import { BUNDLED_CATALOGS } from '../models/bundled';
import { SYNCED_PROVIDERS, type SyncedProvider } from '../models/entry';
import { buildCatalogUpdate, parseModelCatalog, type ModelCatalogUpdate, type ModelSources } from '../models/sync';
import { useModelCatalogStore } from '../stores/modelCatalogStore';
import { errorMessage, logger } from '../utils/logger';

function applySavedCatalog(provider: SyncedProvider, text: string): void {
  try {
    const catalog = parseModelCatalog(provider, JSON.parse(text));
    // Una versione nuova dell'app può includere un elenco più recente di quello salvato.
    if (Date.parse(catalog.syncedAt) < Date.parse(BUNDLED_CATALOGS[provider].syncedAt)) return;
    useModelCatalogStore.getState().replaceProvider(provider, catalog);
  } catch (error: unknown) {
    logger.warn('models.saved_catalog_unavailable', { provider, message: errorMessage(error) });
  }
}

/** Mette in uso gli elenchi sincronizzati. Se uno manca o non si legge, resta quello incluso. */
export async function loadSavedModelCatalogs(): Promise<void> {
  try {
    const saved = await invoke<Record<string, string> | null>('model_catalog_read_saved');
    for (const provider of SYNCED_PROVIDERS) {
      const text = saved?.[provider];
      if (text) applySavedCatalog(provider, text);
    }
  } catch (error: unknown) {
    logger.warn('models.saved_catalog_unavailable', { message: errorMessage(error) });
  }
}

/** Rilegge le fonti e sostituisce l'elenco; se un passo fallisce resta quello in uso. */
export async function syncModels(provider: SyncedProvider): Promise<ModelCatalogUpdate> {
  const sources = await invoke<ModelSources>('model_catalog_fetch_sources', { provider });
  const current = useModelCatalogStore.getState().entries.filter((entry) => entry.provider === provider);
  const update = buildCatalogUpdate(provider, sources, current, new Date().toISOString());
  await invoke('model_catalog_save', { provider, catalog: JSON.stringify(update.catalog) });
  useModelCatalogStore.getState().replaceProvider(provider, update.catalog);
  return update;
}
