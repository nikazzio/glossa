import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { syncOpenAiModels } from '../../services/modelCatalogService';
import { useModelSelectionStore } from '../../stores/modelSelectionStore';
import { ProviderModelsSection } from './ProviderModelsSection';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'it' } }) }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('../../services/modelCatalogService', () => ({ syncOpenAiModels: vi.fn() }));
vi.mock('./ApiKeyInput', () => ({ ApiKeyInput: () => null }));

function renderSection(provider: 'openai' | 'gemini', hasKey = true) {
  render(<ProviderModelsSection provider={provider} label={provider} hasKey={hasKey} onKeyChange={() => undefined} />);
}

describe('ProviderModelsSection', () => {
  beforeEach(() => vi.clearAllMocks());

  it('syncs the OpenAI models and reports the changes', async () => {
    vi.mocked(syncOpenAiModels).mockResolvedValue({
      catalog: { syncedAt: '', models: [] }, added: ['gpt-7'], removed: [], undescribed: [],
    });
    renderSection('openai');
    fireEvent.click(screen.getByRole('button', { name: 'settings.models.sync' }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledOnce());
  });

  it('explains when OpenAI rejects the key', async () => {
    vi.mocked(syncOpenAiModels).mockRejectedValue(new Error('openai: HTTP 401'));
    renderSection('openai');
    fireEvent.click(screen.getByRole('button', { name: 'settings.models.sync' }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('settings.models.syncKeyRejected'));
  });

  it('disables the command without a key and says why', () => {
    renderSection('openai', false);
    expect(screen.getByRole('button', { name: 'settings.models.syncNeedsKey' })).toBeDisabled();
  });

  it('offers the command only where a sync exists', () => {
    renderSection('gemini');
    expect(screen.queryByRole('button', { name: 'settings.models.sync' })).not.toBeInTheDocument();
  });

  it('unticks a model and keeps the last one ticked', () => {
    useModelSelectionStore.setState({ enabled: { openai: ['gpt-6-luna', 'gpt-6.1-terra'] } });
    renderSection('openai');
    const ticked = () => screen.getAllByRole('button', { pressed: true });
    expect(ticked()).toHaveLength(2);
    fireEvent.click(ticked()[0]);
    expect(useModelSelectionStore.getState().enabled.openai).toEqual(['gpt-6-luna']);
    expect(ticked()[0]).toBeDisabled();
  });
});
