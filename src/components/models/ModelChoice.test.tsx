import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useModelCatalogStore } from '../../stores/modelCatalogStore';
import { ModelChoice } from './ModelChoice';

vi.mock('../../hooks/useProviderKeyStatus', () => ({ useProviderKeyStatus: () => ({ statuses: { openai: true } }) }));

const initial = useModelCatalogStore.getState();

function renderChoice(props: Partial<Parameters<typeof ModelChoice>[0]> = {}) {
  const onChange = vi.fn();
  render(<ModelChoice provider="openai" model="gpt-6-luna" options={undefined} task="memory" label="Modello" onChange={onChange} {...props} />);
  return onChange;
}

describe('ModelChoice', () => {
  afterEach(() => useModelCatalogStore.setState(initial, true));

  it('keeps showing a model that is no longer available, with a warning', () => {
    const onChange = renderChoice({ model: 'gpt-5-nano' });
    expect(screen.getByRole('combobox', { name: 'Modello' })).toHaveValue('gpt-5-nano');
    expect(screen.getByRole('alert')).toHaveTextContent('models.unavailableHint');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('changes only the parameters when a reasoning level is chosen', () => {
    const onChange = renderChoice();
    fireEvent.click(screen.getByRole('radio', { name: 'pipeline.reasoningEffortHigh' }));
    expect(onChange).toHaveBeenCalledWith({ provider: 'openai', model: 'gpt-6-luna', options: { openai: { reasoningEffort: 'high' } } });
  });

  it('locks service, model and parameters together', () => {
    renderChoice({ disabled: true });
    expect(screen.getByRole('combobox', { name: 'Modello' })).toBeDisabled();
    expect(screen.getByRole('slider', { name: 'pipeline.temperature' })).toBeDisabled();
  });
});
