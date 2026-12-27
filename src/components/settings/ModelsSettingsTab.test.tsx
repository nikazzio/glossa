import { expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ModelsSettingsTab } from './ModelsSettingsTab';

vi.mock('../../services/llmService', () => ({
  settingsService: { isKeyConfigured: vi.fn().mockResolvedValue(false), saveApiKey: vi.fn() },
}));
vi.mock('../../hooks/useProviderKeyStatus', () => ({ useProviderKeyStatus: () => ({ statuses: {}, refresh: vi.fn() }) }));

it('drops a key typed but not saved when the service changes', () => {
  const { container } = render(<ModelsSettingsTab />);
  const keyField = () => container.querySelector('input[type="password"]');
  fireEvent.click(screen.getByRole('tab', { name: 'OpenAI' }));
  fireEvent.click(screen.getByRole('button', { name: 'settings.clickToConfigure' }));
  fireEvent.change(keyField() as HTMLInputElement, { target: { value: 'openai-key' } });
  fireEvent.click(screen.getByRole('tab', { name: 'Anthropic' }));
  expect(keyField()).toBeNull();
});
