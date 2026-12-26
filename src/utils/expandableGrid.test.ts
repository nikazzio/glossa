import { describe, expect, it } from 'vitest';
import { placeExpandable } from './expandableGrid';

const ids = ['a', 'b', 'c', 'd', 'e'];
const rows = (open: string[], columns = 3) => {
  const grid: string[][] = [];
  for (const [id, cell] of placeExpandable(ids, new Set(open), columns)) {
    for (let offset = 0; offset < cell.span; offset += 1) {
      (grid[cell.row - 1] ??= [])[cell.column - 1 + offset] = id;
    }
  }
  return grid.map((row) => Array.from(row, (id) => id ?? '.').join(''));
};

describe('placeExpandable', () => {
  it('keeps the plain order while nothing is open', () => {
    expect(rows([])).toEqual(['abc', 'de']);
  });

  it('widens to the right and pushes the following cards', () => {
    expect(rows(['a'])).toEqual(['aab', 'cde']);
    expect(rows(['b'])).toEqual(['abb', 'cde']);
  });

  it('widens a card on the right edge to the left, moving the one beside it to the next row', () => {
    expect(rows(['c'])).toEqual(['acc', 'bde']);
    expect(placeExpandable(ids, new Set(['c']), 3).get('c')).toMatchObject({ row: 1, side: 'left' });
    expect(rows(['b'], 2)).toEqual(['bb', 'ac', 'de']);
  });

  it('handles several open cards without overlapping them', () => {
    expect(rows(['a', 'b'])).toEqual(['aac', 'bbd', 'e']);
    expect(rows(['b', 'd'])).toEqual(['abb', 'cdd', 'e']);
  });

  it('keeps one card per row in a single column', () => {
    expect(rows(['b'], 1)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
});
