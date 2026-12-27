import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { invoke } from '@tauri-apps/api/core';
import { getKnownModelIds } from '../models/catalog';
import { useModelCatalogStore } from '../stores/modelCatalogStore';
import { loadSavedModelCatalogs, syncModels } from './modelCatalogService';

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));

const initial = useModelCatalogStore.getState();
const sources = {
  available: [{ id: 'gpt-7' }],
  details: {
    'gpt-7': {
      reasoning: false, temperature: true, limit: { context: 1000 },
      modalities: { input: ['text'], output: ['text'] },
    },
  },
};

function answer(replies: Record<string, unknown>) {
  vi.mocked(invoke).mockImplementation(async (command) => {
    const reply = replies[command];
    if (reply instanceof Error) throw reply;
    return reply;
  });
}

describe('modelCatalogService', () => {
  beforeEach(() => vi.mocked(invoke).mockReset());
  afterEach(() => useModelCatalogStore.setState(initial, true));

  it('uses the synced list immediately and after a restart', async () => {
    answer({ model_catalog_fetch_sources: sources });
    await syncModels('openai');
    expect(getKnownModelIds('openai')).toEqual(['gpt-7']);

    const saved = vi.mocked(invoke).mock.calls.find(([command]) => command === 'model_catalog_save');
    const { catalog } = saved?.[1] as { catalog: string };
    useModelCatalogStore.setState(initial, true);
    answer({ model_catalog_read_saved: { openai: catalog } });
    await loadSavedModelCatalogs();
    expect(getKnownModelIds('openai')).toEqual(['gpt-7']);
  });

  it('keeps the current list when a source or the save fails', async () => {
    const before = getKnownModelIds('openai');
    answer({ model_catalog_fetch_sources: new Error('models.dev: HTTP 500') });
    await expect(syncModels('openai')).rejects.toThrow();
    answer({ model_catalog_fetch_sources: sources, model_catalog_save: new Error('disk full') });
    await expect(syncModels('openai')).rejects.toThrow();
    expect(getKnownModelIds('openai')).toEqual(before);
  });

  it('prefers the bundled list when it is newer than the saved one', async () => {
    const before = getKnownModelIds('openai');
    const old = { syncedAt: '2026-01-01T00:00:00.000Z', models: [{
      id: 'gpt-old', provider: 'openai', status: 'stable', reasoning: 'non_reasoning', contextWindow: 1000, description: '',
    }] };
    answer({ model_catalog_read_saved: { openai: JSON.stringify(old) } });
    await loadSavedModelCatalogs();
    expect(getKnownModelIds('openai')).toEqual(before);
  });

  it('keeps the bundled list when the saved one is unreadable', async () => {
    const before = getKnownModelIds('openai');
    answer({ model_catalog_read_saved: { openai: '{"models":[]}' } });
    await loadSavedModelCatalogs();
    expect(getKnownModelIds('openai')).toEqual(before);
  });

  it('replaces only the synced service and survives an unreadable file of another one', async () => {
    const openai = getKnownModelIds('openai');
    const catalog = { syncedAt: '2027-01-01T00:00:00.000Z', models: [{
      id: 'deepseek-x', provider: 'deepseek', status: 'stable', reasoning: 'non_reasoning', contextWindow: 1000, description: '',
    }] };
    answer({ model_catalog_read_saved: { openai: 'not json', deepseek: JSON.stringify(catalog) } });
    await loadSavedModelCatalogs();
    expect(getKnownModelIds('deepseek')).toEqual(['deepseek-x']);
    expect(getKnownModelIds('openai')).toEqual(openai);
  });
});
