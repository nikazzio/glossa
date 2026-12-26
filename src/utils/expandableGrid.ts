/** Dove sta una scheda in una griglia le cui schede si possono allargare. */
export interface GridCell {
  /** Riga e colonna da 1, come le vuole il CSS. */
  row: number;
  column: number;
  span: 1 | 2;
  /** Da che parte si apre: a sinistra per l'ultima colonna, dove a destra non c'è posto. */
  side: 'left' | 'right';
}

/**
 * Mette le schede in fila; quelle aperte prendono due posti.
 *
 * Una scheda dell'ultima colonna si allarga a sinistra e resta dov'era: a
 * capo, invece, sarebbe sparita da sotto il puntatore e una scheda successiva
 * sarebbe risalita al suo posto. Quella accanto passa alla riga dopo e spinge le
 * successive.
 */
export function placeExpandable(ids: readonly string[], open: ReadonlySet<string>, columns: number): Map<string, GridCell> {
  const cells = new Map<string, GridCell>();
  const taken = new Map<string, string>();
  const slot = (row: number, column: number) => `${row}:${column}`;

  const put = (id: string, row: number, column: number, span: 1 | 2, side: GridCell['side']) => {
    for (let offset = 0; offset < span; offset += 1) taken.set(slot(row, column + offset), id);
    cells.set(id, { row, column, span, side });
  };
  const firstFree = (span: 1 | 2): { row: number; column: number } => {
    for (let row = 1; ; row += 1) {
      for (let column = 1; column + span - 1 <= columns; column += 1) {
        if (!taken.has(slot(row, column)) && (span === 1 || !taken.has(slot(row, column + 1)))) return { row, column };
      }
    }
  };

  for (const id of ids) {
    const { row, column } = firstFree(1);
    const neighbour = column === columns ? taken.get(slot(row, column - 1)) : undefined;
    const canOpenLeft = neighbour !== undefined && cells.get(neighbour)?.span === 1;
    if (!open.has(id) || columns < 2) {
      put(id, row, column, 1, canOpenLeft ? 'left' : 'right');
    } else if (canOpenLeft) {
      put(id, row, column - 1, 2, 'left');
      const next = firstFree(1);
      put(neighbour, next.row, next.column, 1, 'right');
    } else {
      const free = firstFree(2);
      put(id, free.row, free.column, 2, 'right');
    }
  }
  return cells;
}
