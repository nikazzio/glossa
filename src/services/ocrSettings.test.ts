import { describe, expect, it } from 'vitest';
import { resolveOcrSettings } from './transcriptionService';

const workspace = {
  ocrDefaultPrompt: '', ocrDefaultProvider: 'openai' as const, ocrDefaultModel: 'gpt-6-luna',
  ocrOptions: { openai: { reasoningEffort: 'medium' as const } },
};
const inherited = { ocr_provider: null, ocr_model: null, ocr_prompt: null, ocr_options: null };

describe('resolveOcrSettings', () => {
  it('takes service, model and parameters from the workspace', () => {
    expect(resolveOcrSettings(inherited, workspace)).toMatchObject({ model: 'gpt-6-luna', options: workspace.ocrOptions });
  });

  it('uses the document parameters once the document has its own service', () => {
    const document = { ...inherited, ocr_provider: 'openai', ocr_model: 'gpt-6.2-sol', ocr_options: '{"openai":{"reasoningEffort":"high"}}' };
    expect(resolveOcrSettings(document, workspace)).toMatchObject({ model: 'gpt-6.2-sol', options: { openai: { reasoningEffort: 'high' } } });
  });

  it('does not lend the workspace model to a document whose own model is still empty', () => {
    const document = { ...inherited, ocr_provider: 'ollama' };
    expect(resolveOcrSettings(document, workspace)).toMatchObject({ provider: 'ollama', model: '' });
  });

  it('never lends the workspace parameters to a document with its own service', () => {
    const document = { ...inherited, ocr_provider: 'openai', ocr_model: 'gpt-6.2-sol' };
    expect(resolveOcrSettings(document, workspace).options).toBeUndefined();
  });
});
