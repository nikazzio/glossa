import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useModelSelectionStore } from '../stores/modelSelectionStore';
import { select } from './dbService';
import { initialiseModelSelection } from './modelSelectionService';

vi.mock('./dbService', () => ({ select: vi.fn() }));

describe('initialiseModelSelection', () => {
  beforeEach(() => {
    useModelSelectionStore.setState({ enabled: {} });
    vi.mocked(select).mockReset().mockImplementation(async (sql: string) => sql.includes('judge_provider')
      ? [{ provider: 'openai', model: 'gpt-5.4-mini' }, { provider: 'openai', model: 'gpt-5-nano' }]
      : [{ stages: JSON.stringify([
        { provider: 'openai', model: 'gpt-5.4', enabled: true },
        { provider: 'openai', model: 'gpt-5.2', enabled: false },
      ]) }]);
  });

  it('enables the latest generation and the models in use that are still offered', async () => {
    await initialiseModelSelection();
    const { openai, anthropic, gemini } = useModelSelectionStore.getState().enabled;
    expect(openai).toEqual(expect.arrayContaining(['gpt-6-luna', 'gpt-6.3-astra', 'gpt-5.6-terra', 'gpt-5.4-mini', 'gpt-5.4']));
    expect(openai).not.toContain('gpt-5.2');
    expect(openai).not.toContain('gpt-5-nano');
    expect(anthropic).toEqual(expect.arrayContaining(['claude-sonnet-5-6', 'claude-opus-5-6', 'claude-haiku-5-5']));
    expect(anthropic).not.toContain('claude-sonnet-4-6');
    expect(gemini).toEqual(expect.arrayContaining(['gemini-helium', 'gemini-4-neon']));
    expect(gemini).not.toContain('gemini-3.8-flash');
  });

  it('never touches a selection already made', async () => {
    const enabled = { openai: ['gpt-5.5'], gemini: [], anthropic: [], deepseek: [] };
    useModelSelectionStore.setState({ enabled });
    await initialiseModelSelection();
    expect(useModelSelectionStore.getState().enabled).toEqual(enabled);
    expect(select).not.toHaveBeenCalled();
  });
});
