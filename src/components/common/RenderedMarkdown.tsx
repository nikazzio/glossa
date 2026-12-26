import type { MouseEvent } from 'react';
import { useOpenExternal } from '../ui';

/** Markdown già reso in HTML sicuro. I collegamenti web si aprono nel browser
 *  di sistema: seguirli qui sostituirebbe la finestra di Glossa. */
export function RenderedMarkdown({ html }: { html: string }) {
  const openExternal = useOpenExternal();

  const handleLink = (event: MouseEvent<HTMLDivElement>) => {
    const href = (event.target as HTMLElement).closest('a[href]')?.getAttribute('href');
    if (!href || href.startsWith('#')) return;
    event.preventDefault();
    if (/^https?:\/\//i.test(href)) openExternal(href);
  };

  // I collegamenti dentro il testo restano elementi `a`: Invio li attiva come un clic.
  // eslint-disable-next-line jsx-a11y-x/click-events-have-key-events, jsx-a11y-x/no-static-element-interactions
  return <div onClick={handleLink} onAuxClick={handleLink} dangerouslySetInnerHTML={{ __html: html }} />;
}
