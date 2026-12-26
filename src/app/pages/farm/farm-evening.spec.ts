import { describe, expect, it } from 'vite-plus/test';
import { lanternsOf, sleepyAt, veilAt } from './farm-evening';
import { layoutFor } from './farm-layout';

describe('the evening on the farm', () => {
  const at = (fox: boolean) =>
    layoutFor(
      600,
      500,
      { places: fox ? [8, 6] : [8], trays: [1, 1, 0], trucks: fox ? 2 : 1 },
      { timed: true },
    );
  it('has lanterns round every farm and none where an animal stands', () => {
    for (const fox of [false, true]) {
      const { yards } = at(fox);
      const spots = lanternsOf(at(fox));
      expect(spots).toHaveLength(yards.length * 8);
      for (const { x, z } of spots) {
        const inside = yards.some(
          (yard) =>
            Math.abs(x - yard.x) < yard.w / 2 - 0.05 && Math.abs(z - yard.z) < yard.d / 2 - 0.05,
        );
        expect(inside).toBe(false);
      }
    }
  });
  it('makes one animal after the other sleepy, and nobody by day', () => {
    const asleep = (gone: number) => [0, 1, 2, 3].filter((n) => sleepyAt(gone, n, 4) === 1).length;
    expect([0, 0.3, 0.6, 0.8, 1].map(asleep)).toEqual([0, 0, 1, 3, 4]);
  });
  it('draws a veil that gets thicker, and none by day', () => {
    const thick = [0, 0.25, 0.5, 0.75, 1].map((gone) => veilAt(gone).opacity);
    expect(thick[0]).toBe(0);
    for (let n = 1; n < thick.length; n++) expect(thick[n]).toBeGreaterThan(thick[n - 1]!);
    expect(thick.at(-1)).toBeLessThan(0.45);
  });
});
