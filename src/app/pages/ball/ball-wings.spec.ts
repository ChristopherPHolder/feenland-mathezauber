import { describe, expect, it } from 'vite-plus/test';
import {
  allWings,
  FEATURES,
  fits,
  keyOf,
  matchOf,
  planeOf,
  spreadOf,
  thirdOf,
  type Trio,
  triosIn,
  type Wing,
} from './ball-wings';

describe('The butterflies', () => {
  it('knows same, different and odd', () => {
    const trio: Trio = [
      [0, 1, 0, 0],
      [1, 1, 0, 0],
      [2, 1, 1, 0],
    ];
    expect(FEATURES.map((feature) => matchOf(trio, feature))).toEqual([
      'different',
      'same',
      'odd',
      'same',
    ]);
    expect(fits(trio)).toBe(false);
    expect(spreadOf(trio)).toBe(1);
  });

  it('has exactly one third for every two', () => {
    const all = allWings(3);
    expect(new Set(all.map(keyOf)).size).toBe(27);
    for (const a of all)
      for (const b of all) {
        if (a === b) continue;
        const good = all.filter((c) => c !== a && c !== b && fits([a, b, c]));
        expect(good.map(keyOf)).toEqual([keyOf(thirdOf(a, b))]);
      }
  });

  it('finds every trio once, and leaves empty places out', () => {
    const plane = planeOf([0, 0, 0, 0], [1, 0, 0, 0], [0, 1, 0, 0]);
    expect(triosIn(plane)).toHaveLength(12);
    const holes: (Wing | null)[] = plane.map((wing, n) => (n < 3 ? null : wing));
    expect(triosIn(holes)).toEqual([
      [3, 4, 5],
      [6, 7, 8],
    ]);
  });

  it('empties a garden of nine whichever trio leaves', () => {
    const plane = planeOf([0, 1, 2, 0], [1, 1, 0, 2], [0, 1, 1, 1]);
    const empties = (field: readonly (Wing | null)[]): boolean =>
      field.every((wing) => !wing) ||
      (triosIn(field).length > 0 &&
        triosIn(field).every((trio) =>
          empties(field.map((wing, n) => (trio.includes(n) ? null : wing))),
        ));
    expect(empties(plane)).toBe(true);
  });
});
