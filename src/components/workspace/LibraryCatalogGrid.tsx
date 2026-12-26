import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import { EASE_EDITORIAL, MOTION_DURATION_MOVE } from '../layout/motion';
import { ListReveal } from '../ui';
import { CATALOG_GRID_CLASSNAME, CATALOG_GRID_FRAME_CLASSNAME } from '../ui/catalogStyles';
import { placeExpandable, type GridCell } from '../../utils/expandableGrid';
import type { LibraryCatalogEntry } from '../../types';

interface Offset {
  left: number;
  top: number;
}

/** Posizioni dentro la griglia: non cambiano scorrendo la pagina né durante un'animazione. */
function offsetsOf(items: Map<string, HTMLElement>): Map<string, Offset> {
  return new Map([...items].map(([id, item]) => [id, { left: item.offsetLeft, top: item.offsetTop }]));
}

const TIMING: KeyframeAnimationOptions = {
  duration: MOTION_DURATION_MOVE * 1000,
  easing: `cubic-bezier(${EASE_EDITORIAL.join(',')})`,
};

/**
 * Le copertine della Biblioteca. Aprendo i dettagli la scheda scelta si
 * allarga scoprendo il riquadro, e le altre scivolano al posto nuovo: senza
 * vederle muoversi non si capirebbe dove sono finite.
 */
export function LibraryCatalogGrid({ entries, open, stagger, children }: {
  entries: LibraryCatalogEntry[];
  open: ReadonlySet<string>;
  stagger: boolean;
  children: (entry: LibraryCatalogEntry, side: GridCell['side']) => ReactNode;
}) {
  const reducedMotion = useReducedMotion();
  const gridRef = useRef<HTMLDivElement>(null);
  const items = useRef(new Map<string, HTMLElement>());
  const offsets = useRef(new Map<string, Offset>());
  const shownOpen = useRef(open);
  const [columns, setColumns] = useState(0);

  const measure = useCallback(() => {
    if (!gridRef.current) return;
    setColumns(getComputedStyle(gridRef.current).gridTemplateColumns.split(' ').filter((track) => track.endsWith('px')).length);
    offsets.current = offsetsOf(items.current);
  }, []);

  useLayoutEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    if (gridRef.current) observer.observe(gridRef.current);
    return () => observer.disconnect();
  }, [measure]);

  const cells = columns > 1 ? placeExpandable(entries.map((entry) => entry.source.id), open, columns) : null;

  useLayoutEffect(() => {
    const before = offsets.current;
    const previous = shownOpen.current;
    offsets.current = offsetsOf(items.current);
    shownOpen.current = open;
    if (previous === open || reducedMotion) return;

    for (const [id, item] of items.current) {
      if (previous.has(id) !== open.has(id)) {
        // La scheda scelta non si sposta: si scopre dal suo lato fermo.
        const cell = cells?.get(id);
        if (!open.has(id) || cell?.span !== 2) continue;
        const hidden = cell.side === 'left' ? 'inset(0 0 0 50%)' : 'inset(0 50% 0 0)';
        item.animate?.([{ clipPath: hidden }, { clipPath: 'inset(0)' }], TIMING);
        continue;
      }
      const from = before.get(id);
      const to = offsets.current.get(id);
      if (!from || !to || (from.left === to.left && from.top === to.top)) continue;
      item.animate?.(
        [{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)` }, { transform: 'none' }],
        TIMING,
      );
    }
  }, [open, cells, reducedMotion]);

  return (
    <div className={CATALOG_GRID_FRAME_CLASSNAME}>
      <div ref={gridRef} className={`relative ${CATALOG_GRID_CLASSNAME}`}>
        {entries.map((entry, index) => {
          const id = entry.source.id;
          const cell = cells?.get(id);
          return (
            <div
              key={id}
              ref={(item) => {
                if (item) items.current.set(id, item);
                else items.current.delete(id);
              }}
              className="min-w-0"
              style={cell && { gridRow: cell.row, gridColumn: `${cell.column} / span ${cell.span}` }}
            >
              <ListReveal index={index} stagger={stagger} className="h-full">
                {children(entry, cell?.side ?? 'right')}
              </ListReveal>
            </div>
          );
        })}
      </div>
    </div>
  );
}
