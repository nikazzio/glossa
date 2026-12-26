import { fireEvent, render, screen } from '@testing-library/react';
import { openUrl } from '@tauri-apps/plugin-opener';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RenderedMarkdown } from './RenderedMarkdown';

vi.mock('@tauri-apps/plugin-opener', () => ({ openUrl: vi.fn().mockResolvedValue(undefined) }));

describe('RenderedMarkdown', () => {
  beforeEach(() => vi.clearAllMocks());

  it('opens web links in the system browser without navigating the window', () => {
    render(<RenderedMarkdown html={'<p><a href="https://example.org/a">fonte</a></p>'} />);

    const followed = fireEvent.click(screen.getByText('fonte'));

    expect(followed).toBe(false);
    expect(openUrl).toHaveBeenCalledWith('https://example.org/a');
  });

  it('ignores links that are not web addresses', () => {
    render(<RenderedMarkdown html={'<a href="altra-pagina">relativo</a>'} />);

    expect(fireEvent.click(screen.getByText('relativo'))).toBe(false);
    expect(openUrl).not.toHaveBeenCalled();
  });
});
