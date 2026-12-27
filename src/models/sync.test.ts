import { describe, expect, it } from 'vitest';
import type { ModelEntry } from './entry';
import { buildOpenAiCatalogUpdate, parseModelCatalog } from './sync';

const SYNCED_AT = '2026-12-26T10:00:00.000Z';

function detail(overrides: Record<string, unknown> = {}) {
  return {
    description: 'A model',
    reasoning: true,
    reasoning_options: [{ type: 'effort', values: ['max', 'low', 'medium'] }],
    temperature: false,
    modalities: { input: ['text', 'image'], output: ['text'] },
    limit: { context: 1_050_000 },
    cost: { input: 2, output: 10, cache_read: 0.1 },
    ...overrides,
  };
}

function build(details: Record<string, unknown>, current: ModelEntry[] = [], shutdown: Record<string, string> = {}) {
  const available = Object.keys(details).map((id) => ({ id, shutdown_date: shutdown[id] ?? null }));
  return buildOpenAiCatalogUpdate({ available, details }, current, SYNCED_AT);
}

const previous: ModelEntry = {
  id: 'gpt-5-nano', provider: 'openai', status: 'stable', reasoning: 'optional',
  contextWindow: 400_000, pricing: { input: 0.05, output: 0.4 }, description: 'Old',
};

describe('buildOpenAiCatalogUpdate', () => {
  it('describes a model that always reasons with its own levels, in order', () => {
    const { catalog } = build({ 'gpt-6.2-sol': detail() });
    expect(catalog.models[0]).toMatchObject({
      id: 'gpt-6.2-sol',
      reasoning: 'reasoning',
      reasoningEfforts: ['low', 'medium', 'max'],
      supportsTemperature: false,
      supportsVision: true,
      contextWindow: 1_050_000,
      pricing: { input: 2, output: 10, cachedInputRatio: 0.05 },
    });
  });

  it('leaves out specialised variants, dated copies, aliases and other kinds of model', () => {
    const { catalog } = build({
      'gpt-6-luna': detail(),
      'gpt-6-luna-healthcare': detail(),
      'gpt-6-luna-2026-09-22': detail(),
      'gpt-5.6': detail(),
      'gpt-5.3-codex': detail(),
      'gpt-daybreak-blue-latest': detail(),
      'text-embedding-3-small': detail({ type: 'embedding' }),
      'gpt-9-voice': detail({ modalities: { input: ['text'], output: ['text', 'audio'] } }),
    });
    expect(catalog.models.map((entry) => entry.id)).toEqual(['gpt-6-luna']);
  });

  it('keeps an unknown price unknown', () => {
    const { catalog } = build({ 'gpt-7-a': detail({ cost: undefined }), 'gpt-7-b': detail() });
    expect(catalog.models.find((entry) => entry.id === 'gpt-7-a')?.pricing).toBeUndefined();
  });

  it('keeps the closing date and drops a model already closed', () => {
    const { catalog } = build(
      { 'gpt-5.4-nano': detail(), 'gpt-5': detail() }, [],
      { 'gpt-5.4-nano': '2027-04-01', 'gpt-5': '2026-12-11' },
    );
    expect(catalog.models).toHaveLength(1);
    expect(catalog.models[0].shutdownDate).toBe('2027-04-01');
  });

  it('keeps a vanished model as unavailable and reports the changes once', () => {
    const first = build({ 'gpt-6-luna': detail() }, [previous]);
    expect(first.added).toEqual(['gpt-6-luna']);
    expect(first.removed).toEqual(['gpt-5-nano']);
    expect(first.catalog.models.at(-1)).toMatchObject({ id: 'gpt-5-nano', status: 'unavailable', pricing: previous.pricing });

    const second = build({ 'gpt-6-luna': detail() }, first.catalog.models);
    expect(second.added).toEqual([]);
    expect(second.removed).toEqual([]);
  });

  it('reports models that models.dev does not describe yet', () => {
    const update = buildOpenAiCatalogUpdate(
      { available: [{ id: 'gpt-7' }, { id: 'gpt-6-luna' }, { id: 'whisper-1' }], details: { 'gpt-6-luna': detail() } },
      [], SYNCED_AT,
    );
    expect(update.undescribed).toEqual(['gpt-7']);
  });

  it('keeps a known model that is still offered but no longer described', () => {
    const update = buildOpenAiCatalogUpdate(
      { available: [{ id: 'gpt-5-nano', shutdown_date: '2027-05-01' }], details: {} }, [previous], SYNCED_AT,
    );
    expect(update.catalog.models).toEqual([{ ...previous, shutdownDate: '2027-05-01' }]);
    expect(update.removed).toEqual([]);
    expect(update.undescribed).toEqual([]);
  });

  it('rejects sources without any usable model', () => {
    expect(() => build({})).toThrow();
    expect(() => buildOpenAiCatalogUpdate({ available: {}, details: {} }, [], SYNCED_AT)).toThrow();
  });
});

describe('parseModelCatalog', () => {
  it('reads back a catalog just built', () => {
    const { catalog } = build({ 'gpt-6-luna': detail() }, [previous]);
    expect(parseModelCatalog('openai', JSON.parse(JSON.stringify(catalog)))).toEqual(catalog);
  });

  it('rejects entries of another provider or without a context', () => {
    expect(() => parseModelCatalog('gemini', { syncedAt: SYNCED_AT, models: [previous] })).toThrow();
    expect(() => parseModelCatalog('openai', { syncedAt: SYNCED_AT, models: [{ ...previous, contextWindow: 0 }] })).toThrow();
  });
});
