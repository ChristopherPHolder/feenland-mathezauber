import { describe, expect, it } from 'vite-plus/test';
import { RIM } from './robots-figure';
import { benchLayout, robotLayout } from './robots-layout';
import { BELLIES } from './robots-stages';

/** The scene on the screens the game is played on, from a small phone to a big tablet. */
const SCREENS = [
  [320, 220],
  [366, 330],
  [366, 460],
  [500, 300],
  [330, 230],
  [744, 560],
  [1000, 440],
  [1160, 600],
] as const;

describe('robots-layout', () => {
  it.each(SCREENS)('keeps every belly on a screen of %i x %i, big enough to hit', (w, h) => {
    for (const belly of BELLIES)
      for (const timed of [false, true]) {
        const at = robotLayout(w, h, belly, { timed });
        expect(at.left - RIM * at.cell).toBeGreaterThanOrEqual(0);
        expect(at.top - RIM * at.cell).toBeGreaterThanOrEqual(timed ? 38 : 0);
        expect(at.top + (belly.height + RIM) * at.cell).toBeLessThanOrEqual(h);
        expect(at.cell).toBeGreaterThan(h > 300 ? 38 : 24);
        // At least the eyes look out over the belly.
        expect(at.head).toBeGreaterThanOrEqual(0.5);
      }
  });

  it.each([
    [300, 120],
    [270, 150],
    [180, 200],
    [600, 130],
    [900, 100],
  ])('lays the parts out on a bench of %i x %i without one on top of another', (w, h) => {
    for (const reaches of [
      [2, 3],
      [3, 3, 2],
      [4, 3, 3, 2],
      [4, 4, 3, 3, 3, 3, 2],
    ]) {
      const { slots, cell } = benchLayout(w, h, reaches);
      expect(cell).toBeGreaterThan(10);
      slots.forEach(({ x, y, size }, n) => {
        expect(x).toBeGreaterThanOrEqual(-0.01);
        expect(y).toBeGreaterThanOrEqual(-0.01);
        expect(x + size).toBeLessThanOrEqual(w + 0.01);
        expect(y + size).toBeLessThanOrEqual(h + 0.01);
        for (const other of slots.slice(n + 1))
          expect(
            other.x >= x + size - 0.01 || other.y >= y + size - 0.01 || other.y + other.size <= y,
          ).toBe(true);
      });
    }
  });
});
