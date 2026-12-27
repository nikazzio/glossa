import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { PromptTemplate } from '../../types';
import { MemoryExtractorSettings } from './MemoryExtractorSettings';
import { OcrSettingsSection } from './OcrSettingsSection';

const template = { id: 't', name: 'Pro', prompt: 'Testo', defaultModel: 'gemini-2.5-pro' } as PromptTemplate;

vi.mock('../../hooks/useProviderKeyStatus', () => ({ useProviderKeyStatus: () => ({ statuses: { gemini: true } }) }));
vi.mock('../prompt/PromptPanel', () => ({
  PromptPanel: ({ onSave }: { onSave: (text: string, used: PromptTemplate) => void }) => (
    <button type="button" onClick={() => onSave(template.prompt, template)}>apply</button>
  ),
}));

const thinkingOff = { gemini: { thinkingBudget: 0, temperature: 0.3 } };
const expected = {
  provider: 'gemini',
  model: 'gemini-2.5-pro',
  options: { gemini: { thinkingBudget: undefined, temperature: 0.3 } },
};

describe('applying a template that names only a model', () => {
  it('drops the previous reasoning level in the OCR settings', () => {
    const onChoiceChange = vi.fn();
    render(
      <OcrSettingsSection provider="gemini" model="gemini-2.5-flash" options={thinkingOff} prompt=""
        onChoiceChange={onChoiceChange} onPromptChange={vi.fn()} separateNotes={false} onSeparateNotesChange={vi.fn()} />,
    );
    fireEvent.click(screen.getByText('apply'));
    expect(onChoiceChange).toHaveBeenCalledWith(expected);
  });

  it('drops the previous reasoning level in the memory settings', () => {
    const onChoiceChange = vi.fn();
    render(
      <MemoryExtractorSettings choice={{ provider: 'gemini', model: 'gemini-2.5-flash', options: thinkingOff }} prompt=""
        onChoiceChange={onChoiceChange} onPromptChange={vi.fn()} />,
    );
    fireEvent.click(screen.getByText('apply'));
    expect(onChoiceChange).toHaveBeenCalledWith(expected);
  });
});
