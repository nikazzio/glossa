import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { ModelProvider } from '../types';

interface ModelSelectionState {
  /** I modelli attivati nelle Impostazioni, per provider; assente = non ancora scelto. */
  enabled: Partial<Record<ModelProvider, string[]>>;
  setEnabled: (provider: ModelProvider, models: string[]) => void;
}

export const useModelSelectionStore = create<ModelSelectionState>()(
  persist(
    (set) => ({
      enabled: {},
      setEnabled: (provider, models) =>
        set((state) => ({ enabled: { ...state.enabled, [provider]: models } })),
    }),
    { name: 'glossa-model-selection', storage: createJSONStorage(() => localStorage) },
  ),
);
