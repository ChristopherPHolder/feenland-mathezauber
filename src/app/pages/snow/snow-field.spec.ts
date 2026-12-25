import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import {
  around,
  besides,
  cellOf,
  columnName,
  type Grid,
  hide,
  LONG_THINGS,
  nameOf,
  pickGoals,
  rowName,
  squaresOf,
  swapped,
  waysToLie,
  xOf,
  yOf,
} from './snow-field';

const field = (columns: number, points = false): Grid => ({ columns, rows: columns, points });

describe('the names of the squares', () => {
  it('counts letters to the right and numbers up, from the lower left corner', () => {
    const grid = field(5);
    expect(nameOf(grid, 0, 'en')).toBe('A1');
    expect(nameOf(grid, cellOf(grid, 2, 3), 'de')).toBe('C4');
    expect([xOf(grid, 17), yOf(grid, 17)]).toEqual([2, 3]);
    expect(columnName(field(8), 7) + rowName(field(8), 7)).toBe('H8');
  });

  it('writes a point the way it is written at school, and starts at 0', () => {
    const grid = field(6, true);
    const n = cellOf(grid, 3, 4);
    expect(nameOf(grid, 0, 'en')).toBe('(0, 0)');
    expect(nameOf(grid, n, 'en')).toBe('(3, 4)');
    expect(nameOf(grid, n, 'de')).toBe('(3 | 4)');
    expect(nameOf(grid, n, 'fr')).toBe('(3 ; 4)');
    expect(nameOf(grid, n, 'es')).toBe('(3, 4)');
  });

  it('knows which square somebody finds who mixes the two up', () => {
    const grid = field(5);
    expect(swapped(grid, cellOf(grid, 2, 3))).toBe(cellOf(grid, 3, 2));
    expect(swapped(grid, cellOf(grid, 2, 2))).toBeNull();
    expect(swapped({ columns: 6, rows: 4, points: false }, 5)).toBeNull();
  });
});

describe('what lies under the snow', () => {
  it('finds the squares beside and round a square', () => {
    const grid = field(4);
    expect([...besides(grid, 0)].sort((a, b) => a - b)).toEqual([1, 4]);
    expect(besides(grid, 5)).toHaveLength(4);
    expect([...around(grid, [0, 1])].sort((a, b) => a - b)).toEqual([2, 4, 5, 6]);
  });

  it('knows every way something can lie', () => {
    expect(waysToLie(field(5), 3)).toHaveLength(30);
    expect(waysToLie(field(5), 1)).toHaveLength(25);
  });

  it('never lets two things touch, or stick out of the field', () => {
    const grid = field(8);
    for (let seed = 1; seed <= 60; seed++) {
      const things = hide(grid, LONG_THINGS, seeded(seed));
      expect(things).toHaveLength(LONG_THINGS.length);
      for (const thing of things) {
        const squares = squaresOf(grid, thing);
        const line = new Set(squares.map((n) => (thing.up ? xOf(grid, n) : yOf(grid, n))));
        expect(line.size).toBe(1);
        const near = new Set([...squares, ...around(grid, squares)]);
        for (const other of things)
          if (other !== thing) expect(squaresOf(grid, other).some((n) => near.has(n))).toBe(false);
      }
    }
  });

  it('picks squares where a mixed up letter and number show', () => {
    for (const [grid, count] of [
      [field(4), 6],
      [field(5), 6],
      [field(8), 8],
      [field(6, true), 8],
    ] as const)
      for (let seed = 1; seed <= 80; seed++) {
        const goals = pickGoals(grid, count, seeded(seed));
        expect(new Set(goals).size).toBe(count);
        expect(goals.filter((n) => xOf(grid, n) === yOf(grid, n)).length).toBeLessThanOrEqual(1);
      }
  });
});
