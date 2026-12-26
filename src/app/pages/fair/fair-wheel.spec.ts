import { describe, expect, it } from 'vite-plus/test';
import { stallFor } from './fair-layout';
import { LAMPS, placeBigWheel, ridesLit, spokeLit, SPOKES, TURNS } from './fair-wheel';

const spokes = Array.from({ length: SPOKES }, (_, n) => n);

describe('the big wheel behind the stall', () => {
  it('puts out one spoke after another, all over the wheel', () => {
    expect([...TURNS].sort((a, b) => a - b)).toEqual(spokes);
    const burning = (gone: number, from = 0, to = SPOKES) =>
      spokes.slice(from, to).filter((n) => spokeLit(n, gone)).length;
    expect(burning(0)).toBe(SPOKES);
    expect(burning(1)).toBe(0);
    for (let gone = 0.1; gone <= 1; gone += 0.1)
      expect(burning(gone)).toBeLessThan(burning(gone - 0.1));
    // Both sides get darker at the same pace: one of them may be hidden.
    for (const gone of [0.3, 0.5, 0.7])
      expect(Math.abs(burning(gone, 0, 6) - burning(gone, 7, 13))).toBeLessThanOrEqual(1);
  });

  it('stands over the counter and under the awning on every screen', () => {
    for (const [w, h] of [
      [390, 570],
      [768, 700],
      [1000, 420],
      [560, 300],
    ] as const) {
      // prettier-ignore
      const stall = stallFor(w, h, true);
      const { y, r } = placeBigWheel(stall);
      expect(y).toBeGreaterThan(stall.counter);
      expect(y + r * 1.04).toBeLessThan(stall.top);
      expect(r).toBeGreaterThan(1.8);
    }
    expect(LAMPS.every(({ y }) => y > -0.07)).toBe(true);
  });

  it('takes the light of the rides one by one, and leaves it without a lantern', () => {
    expect(ridesLit(['tent', 'gate', 'train'], 0)).toHaveLength(3);
    expect(ridesLit(['tent', 'gate', 'train'], 0.5)).toEqual(['gate', 'train']);
    expect(ridesLit(['tent', 'gate', 'train'], 1)).toEqual([]);
    expect(ridesLit([], 0.5)).toEqual([]);
  });
});
