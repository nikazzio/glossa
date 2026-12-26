import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { IconButton } from './IconButton';

describe('IconButton', () => {
  it('stays reachable when off, without acting or clicking what is behind it', () => {
    const onClick = vi.fn();
    const onRowClick = vi.fn();
    render(
      // eslint-disable-next-line jsx-a11y-x/click-events-have-key-events, jsx-a11y-x/no-static-element-interactions
      <div onClick={onRowClick}>
        <IconButton title="Salva — manca il nome" disabled onClick={onClick}>x</IconButton>
      </div>,
    );
    const button = screen.getByRole('button', { name: 'Salva — manca il nome' });

    button.focus();
    fireEvent.click(button);

    expect(button).toHaveFocus();
    expect(onClick).not.toHaveBeenCalled();
    expect(onRowClick).not.toHaveBeenCalled();
  });
});
