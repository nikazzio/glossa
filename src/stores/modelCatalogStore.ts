import { create } from 'zustand';
import { BUNDLED_MODELS } from '../models/bundled';
import type { ModelEntry, ProviderModelCatalog } from '../models/entry';
import type { ModelProvider } from '../types';

interface ModelCatalogState {
  entries: ModelEntry[];
  /** Istante dell'ultima sincronizzazione, solo per i provider sincronizzati. */
  syncedAt: Partial<Record<ModelProvider, string>>;
  replaceProvider: (provider: ModelProvider, catalog: ProviderModelCatalog) => void;
}

export const useModelCatalogStore = create<ModelCatalogState>()((set) => ({
  entries: BUNDLED_MODELS,
  syncedAt: {},
  replaceProvider: (provider, catalog) =>
    set((state) => ({
      entries: [...state.entries.filter((entry) => entry.provider !== provider), ...catalog.models],
      syncedAt: { ...state.syncedAt, [provider]: catalog.syncedAt },
    })),
}));
