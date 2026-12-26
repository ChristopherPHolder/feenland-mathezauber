import { describe, expect, it } from 'vite-plus/test';
import { EVERY, placeAt, slidAt } from './maze-loader-world';

const PIECES = [0, 1, 2, 3, 4];

describe('the loading scene of The Wandering Library', () => {
  it('slides one piece on, and then waits a moment', () => {
    expect(slidAt(0)).toBe(0);
    expect(slidAt(EVERY)).toBeCloseTo(1);
    expect(slidAt(EVERY * 1.9)).toBeCloseTo(2);
    const steps = Array.from({ length: 80 }, (_, n) => slidAt(n * 0.05));
    steps.slice(1).forEach((at, n) => expect(at).toBeGreaterThanOrEqual(steps[n]!));
  });
  it('keeps the pieces beside each other, and hides whoever goes round', () => {
    for (let t = 0; t < EVERY * 6; t += 0.11) {
      const row = PIECES.map((n) => placeAt(n, t)).sort((a, b) => a.x - b.x);
      row.slice(1).forEach(({ x }, n) => expect(x - row[n]!.x).toBeCloseTo(1));
      // At the ends they are small, so nobody sees them jump.
      for (const { x, size } of row) if (x < -2.45 || x > 2.45) expect(size).toBeLessThan(0.15);
    }
  });
});
