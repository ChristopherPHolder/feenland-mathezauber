import { describe, expect, it } from 'vite-plus/test';
import { groundOf } from './nuts-layout';
import { fallingLeaves, heapAt, leftOf, tufts } from './nuts-leaves';

describe('the leaves of the oak', () => {
  const leaves = fallingLeaves(4, 200);
  const down = (gone: number) => leaves.filter(({ at }) => gone >= at).length;

  it('come down one after the other: none at first, all at the end', () => {
    expect(down(0)).toBe(0);
    expect(down(1)).toBe(200);
    for (const gone of [0.25, 0.5, 0.75]) expect(down(gone) / 200).toBeCloseTo(gone, 1);
  });
  it('leave the places for the baskets free', () => {
    const ground = groundOf(4);
    for (const { rest } of leaves)
      if (Math.abs(rest.x) < 2.4) expect(rest.y).toBeGreaterThan(ground);
    expect(heapAt(4, 4)).toBeGreaterThan(heapAt(0, 4) * 5);
  });
  it('thins out the crown, and nothing of it is left', () => {
    const left = (gone: number) => tufts(4).reduce((sum, tuft) => sum + leftOf(tuft, gone), 0);
    expect(left(0)).toBe(46);
    expect(left(0.5)).toBeGreaterThan(12);
    expect(left(0.5)).toBeLessThan(34);
    expect(left(1)).toBe(0);
  });
});
