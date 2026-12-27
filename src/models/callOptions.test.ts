import { afterEach, describe, expect, it } from 'vitest';
import { useModelCatalogStore } from '../stores/modelCatalogStore';
import { getModelEntry } from './catalog';
import { resolveCallOptions, resolveCallTuning } from './callOptions';

const initial = useModelCatalogStore.getState();

describe('resolveCallTuning', () => {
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
    expect(resolveCallTuning('openai', 'gpt-6-luna', undefined, task).effort).toBe(effort);
  });

  it('uses the lowest level when reasoning cannot be switched off', () => {
    const tuning = resolveCallTuning('openai', 'gpt-6.2-sol', { openai: { reasoningEffort: 'none' } }, 'format');
    expect(tuning.effort).toBe('low');
    expect(tuning.efforts).not.toContain('none');
    expect(tuning.temperatureBlock).toBe('model');
  });

  it('allows temperature only without reasoning', () => {
    expect(resolveCallTuning('openai', 'gpt-6-luna', { openai: { reasoningEffort: 'none', temperature: 0.4 } }, 'translation'))
      .toMatchObject({ effort: 'none', temperature: 0.4 });
    expect(resolveCallTuning('openai', 'gpt-6-luna', { openai: { reasoningEffort: 'low', temperature: 0.4 } }, 'translation'))
      .toMatchObject({ temperature: undefined, temperatureBlock: 'reasoning' });
  });

  it('keeps temperature for a model that never reasons', () => {
    expect(resolveCallTuning('openai', 'gpt-4.1', undefined, 'translation')).toEqual({ efforts: [], effort: undefined, temperature: 0 });
  });

  it('sends no temperature to a reasoning model whose levels are not listed yet', () => {
    const entry = getModelEntry('openai', 'gpt-6-luna');
    if (!entry) throw new Error('missing catalogue entry');
    useModelCatalogStore.setState({ entries: [{ ...entry, id: 'gpt-new', reasoning: 'reasoning', reasoningEfforts: [] }] });
    expect(resolveCallTuning('openai', 'gpt-new', { openai: { temperature: 0.4 } }, 'translation'))
      .toEqual({ efforts: [], effort: undefined, temperature: undefined, temperatureBlock: 'unknownLevels' });
  });
});

describe('resolveCallOptions', () => {
  it('declares nothing for an unknown OpenAI model', () => {
    expect(resolveCallOptions('openai', 'my-own-model', { openai: { reasoningEffort: 'high', temperature: 0.5 } }, 'translation'))
      .toEqual({ openai: { reasoningEffort: undefined, temperature: undefined } });
  });

  it.each(['ollama', 'deepl'] as const)('leaves the options of %s as they are', (provider) => {
    const options = { ollama: { temperature: 0.3 } };
    expect(resolveCallOptions(provider, 'any', options, 'translation')).toBe(options);
  });

  it('sends the shown level and the largest answer to DeepSeek and Anthropic', () => {
    expect(resolveCallOptions('deepseek', 'deepseek-flash', undefined, 'translation'))
      .toEqual({ deepseek: { reasoningEffort: 'low', temperature: undefined, maxOutputTokens: 393_216 } });
    expect(resolveCallOptions('anthropic', 'claude-opus-5-6', undefined, 'audit'))
      .toEqual({ anthropic: { reasoningEffort: 'medium', temperature: undefined, maxOutputTokens: 128_000 } });
  });

  it('uses the lowest level where the starting one does not exist', () => {
    expect(resolveCallTuning('deepseek', 'deepseek-v4-pro', undefined, 'audit').effort).toBe('none');
    expect(resolveCallTuning('gemini', 'gemini-3.6-flash', undefined, 'format').effort).toBe('minimal');
    expect(resolveCallTuning('gemini', 'gemini-3.8-flash', undefined, 'format').effort).toBe('low');
  });

  it('never sends a temperature to models that reject or ignore it', () => {
    const chosen = { anthropic: { reasoningEffort: 'none' as const, temperature: 0.4 }, gemini: { temperature: 0.4 } };
    expect(resolveCallTuning('anthropic', 'claude-opus-4-7', chosen, 'translation')).toMatchObject({ temperature: undefined, temperatureBlock: 'model' });
    expect(resolveCallTuning('gemini', 'gemini-3.5-flash-lite', chosen, 'translation')).toMatchObject({ temperature: undefined, temperatureBlock: 'model' });
    expect(resolveCallTuning('anthropic', 'claude-sonnet-4-6', chosen, 'translation').temperature).toBe(0.4);
    expect(resolveCallTuning('gemini', 'gemini-2.5-flash-lite', chosen, 'translation').temperature).toBe(0.4);
  });
});
