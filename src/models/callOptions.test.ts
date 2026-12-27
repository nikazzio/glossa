import { afterEach, describe, expect, it } from 'vitest';
import { useModelCatalogStore } from '../stores/modelCatalogStore';
import { getModelEntry } from './catalog';
import { resolveCallOptions, resolveOpenAiTuning } from './callOptions';

const initial = useModelCatalogStore.getState();

describe('resolveOpenAiTuning', () => {
  afterEach(() => useModelCatalogStore.setState(initial, true));
  it.each([
    ['translation', 'low'],
    ['refine', 'low'],
    ['format', 'none'],
    ['audit', 'medium'],
    ['ocr', 'low'],
    ['memory', 'low'],
    ['prompt-refinement', 'low'],
  ] as const)('starts %s from %s', (task, effort) => {
    expect(resolveOpenAiTuning('gpt-6-luna', undefined, task).effort).toBe(effort);
  });

  it('uses the lowest level when reasoning cannot be switched off', () => {
    const tuning = resolveOpenAiTuning('gpt-6.2-sol', { openai: { reasoningEffort: 'none' } }, 'format');
    expect(tuning.effort).toBe('low');
    expect(tuning.efforts).not.toContain('none');
    expect(tuning.temperatureBlock).toBe('model');
  });

  it('allows temperature only without reasoning', () => {
    expect(resolveOpenAiTuning('gpt-6-luna', { openai: { reasoningEffort: 'none', temperature: 0.4 } }, 'translation'))
      .toMatchObject({ effort: 'none', temperature: 0.4 });
    expect(resolveOpenAiTuning('gpt-6-luna', { openai: { reasoningEffort: 'low', temperature: 0.4 } }, 'translation'))
      .toMatchObject({ temperature: undefined, temperatureBlock: 'reasoning' });
  });

  it('keeps temperature for a model that never reasons', () => {
    expect(resolveOpenAiTuning('gpt-4.1', undefined, 'translation')).toEqual({ efforts: [], effort: undefined, temperature: 0 });
  });

  it('sends no temperature to a reasoning model whose levels are not listed yet', () => {
    const entry = getModelEntry('openai', 'gpt-6-luna');
    if (!entry) throw new Error('missing catalogue entry');
    useModelCatalogStore.setState({ entries: [{ ...entry, id: 'gpt-new', reasoning: 'reasoning', reasoningEfforts: [] }] });
    expect(resolveOpenAiTuning('gpt-new', { openai: { temperature: 0.4 } }, 'translation'))
      .toEqual({ efforts: [], effort: undefined, temperature: undefined, temperatureBlock: 'unknownLevels' });
  });
});

describe('resolveCallOptions', () => {
  it('declares nothing for an unknown OpenAI model', () => {
    expect(resolveCallOptions('openai', 'my-own-model', { openai: { reasoningEffort: 'high', temperature: 0.5 } }, 'translation'))
      .toEqual({ openai: { reasoningEffort: undefined, temperature: undefined } });
  });

  it('leaves the options of other providers as they are', () => {
    const options = { gemini: { thinkingBudget: 0 } };
    expect(resolveCallOptions('gemini', 'gemini-2.5-flash', options, 'translation')).toBe(options);
  });
});
