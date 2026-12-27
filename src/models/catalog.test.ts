import { beforeEach, describe, it, expect, vi } from 'vitest';
import {
  ensureModelInList,
  getDefaultModelId,
  getKnownModelIds,
  getMissingPricingModels,
  getModelEntry,
  getResolvedModelReasoning,
  getSelectableModelIds,
  isModelUnavailable,
  MODEL_PROVIDER_ORDER,
} from './catalog';
import { useModelSelectionStore } from '../stores/modelSelectionStore';
import type { ModelProvider } from '../types';

describe('model catalog', () => {
  beforeEach(() => useModelSelectionStore.setState({ enabled: {} }));

  it('has pricing for every non-ollama model in the known provider catalog', () => {
    const modelOptions = Object.fromEntries(
      MODEL_PROVIDER_ORDER.map((provider) => [provider, getKnownModelIds(provider)]),
    ) as Partial<Record<ModelProvider, string[]>>;
    const missing = getMissingPricingModels(modelOptions);
    expect(missing).toEqual([]);
  });

  it('returns all catalog models for a cloud provider', () => {
    expect(getSelectableModelIds('openai')).toEqual(getKnownModelIds('openai'));
  });

  it('returns the supplied list for ollama', () => {
    expect(getSelectableModelIds('ollama', ['llama3', 'mistral'])).toEqual(['llama3', 'mistral']);
  });

  it('returns empty for ollama when no models provided', () => {
    expect(getSelectableModelIds('ollama')).toEqual([]);
  });

  it('resolves reasoning from the catalog for known ids', () => {
    expect(getResolvedModelReasoning('deepseek', 'deepseek-v4-flash')).toBe('optional');
    expect(getResolvedModelReasoning('anthropic', 'claude-sonnet-4-20250514')).toBe('optional');
  });

  it('falls back to provider-specific inference for unknown ids', () => {
    expect(getResolvedModelReasoning('gemini', 'gemini-9-pro')).toBe('optional');
    expect(getResolvedModelReasoning('openai', 'gpt-unknown')).toBeUndefined();
  });

  it('lists the newest generation first, then the cheapest', () => {
    const ids = getKnownModelIds('openai');
    expect(ids.slice(0, 6)).toEqual(['gpt-6.3-astra', 'gpt-6.2-sol', 'gpt-6.2-astra', 'gpt-6.1-terra', 'gpt-6.1-sol', 'gpt-6-luna']);
  });

  it('offers only the enabled models and proposes the cheapest of them', () => {
    useModelSelectionStore.setState({ enabled: { openai: ['gpt-5.6-sol', 'gpt-6.1-terra'] } });
    expect(getSelectableModelIds('openai')).toEqual(['gpt-6.1-terra', 'gpt-5.6-sol']);
    expect(getDefaultModelId('openai')).toBe('gpt-6.1-terra');
  });

  it('falls back to the cheapest model when every enabled one is gone', () => {
    useModelSelectionStore.setState({ enabled: { openai: ['gpt-5-nano'] } });
    expect(getSelectableModelIds('openai')).toEqual(['gpt-6-luna']);
  });

  it('does not offer a model that is no longer available but still knows its price', () => {
    expect(getKnownModelIds('openai')).not.toContain('gpt-5-nano');
    const entry = getModelEntry('openai', 'gpt-5-nano');
    expect(entry?.status).toBe('unavailable');
    expect(entry?.pricing).toEqual({ input: 0.05, output: 0.4 });
  });

  it('stops offering a model on its closing date, even without a new sync', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2027-01-13T12:00:00Z'));
      expect(getKnownModelIds('openai')).toContain('gpt-4o');
      vi.setSystemTime(new Date('2027-01-14T12:00:00Z'));
      expect(getKnownModelIds('openai')).not.toContain('gpt-4o');
      expect(isModelUnavailable('openai', 'gpt-4o')).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('ensureModelInList appends a missing current model without duplicating an existing one', () => {
    expect(ensureModelInList(['a', 'b'], 'c')).toEqual(['a', 'b', 'c']);
    expect(ensureModelInList(['a', 'b'], 'a')).toEqual(['a', 'b']);
    expect(ensureModelInList(['a', 'b'], '')).toEqual(['a', 'b']);
  });
});
