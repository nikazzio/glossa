import { afterEach, describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useModelCatalogStore } from '../../stores/modelCatalogStore';
import { ModelStatusBadge } from './ModelStatusBadge';

const initial = useModelCatalogStore.getState();
const entry = { provider: 'openai', reasoning: 'optional', contextWindow: 1000, description: '' } as const;

describe('ModelStatusBadge', () => {
  afterEach(() => useModelCatalogStore.setState(initial, true));

  it('renders nothing for an available model without a closing date', () => {
    useModelCatalogStore.setState({ entries: [{ ...entry, id: 'current', status: 'stable' }] });
    const { container } = render(<ModelStatusBadge provider="openai" model="current" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('warns about a model that is no longer available', () => {
    useModelCatalogStore.setState({ entries: [{ ...entry, id: 'gone', status: 'unavailable' }] });
    render(<ModelStatusBadge provider="openai" model="gone" />);
    expect(screen.getByRole('img')).toBeInTheDocument();
  });

  it('warns about a model with a closing date', () => {
    useModelCatalogStore.setState({ entries: [{ ...entry, id: 'closing', status: 'stable', shutdownDate: '2027-04-01' }] });
    render(<ModelStatusBadge provider="openai" model="closing" />);
    expect(screen.getByRole('img')).toBeInTheDocument();
  });
});
