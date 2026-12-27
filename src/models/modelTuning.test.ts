import { describe, expect, it } from 'vitest';
import { getModelTuning, withReasoningEffort, withTemperature } from './modelTuning';

describe('modelTuning', () => {
  it('stores the reasoning level for OpenAI without touching other options', () => {
    const next = withReasoningEffort('openai', { openai: { temperature: 0.4 } }, 'high');
    expect(next).toEqual({ openai: { temperature: 0.4, reasoningEffort: 'high' } });
  });

  it('shows only the levels a model accepts', () => {
    expect(getModelTuning('gemini', 'gemini-4-neon', undefined, 'translation').efforts).toEqual(['low', 'medium', 'high', 'xhigh']);
    expect(getModelTuning('deepseek', 'deepseek-flash', undefined, 'translation').efforts).toEqual(['none', 'low', 'high', 'max']);
    expect(getModelTuning('anthropic', 'claude-haiku-4-5-20251001', undefined, 'translation').efforts).toEqual(['none', 'low', 'medium', 'high']);
    expect(getModelTuning('anthropic', 'claude-opus-5-6', undefined, 'translation').efforts).not.toContain('none');
  });

  it('writes temperature under the provider and caps Anthropic at 1', () => {
    expect(withTemperature('anthropic', undefined, 0.7)).toEqual({ anthropic: { temperature: 0.7 } });
    expect(getModelTuning('anthropic', 'any-model', undefined, 'translation').temperatureMax).toBe(1);
    expect(getModelTuning('openai', 'any-model', undefined, 'translation').temperatureMax).toBe(2);
  });

  it('has no temperature or reasoning controls for Ollama', () => {
    const tuning = getModelTuning('ollama', 'llama3', undefined, 'translation');
    expect(tuning.supportsTemperature).toBe(false);
    expect(tuning.efforts).toEqual([]);
  });
});
