import { describe, expect, it } from 'vite-plus/test';
import { flightAt } from './lake-loader-world';

describe('the loading scene of the Lantern Lake', () => {
  it('flies one smooth round over the pads', () => {
    const start = flightAt(0);
    const end = flightAt(1);
    for (const key of ['x', 'y', 'z'] as const) expect(end[key]).toBeCloseTo(start[key], 6);
    for (let share = 0; share < 1; share += 0.02) {
      const { x, y, z } = flightAt(share);
      expect(Math.abs(x)).toBeLessThanOrEqual(1.36);
      expect(Math.abs(z)).toBeLessThan(0.5);
      // Always over the lanterns.
      expect(y).toBeGreaterThan(0.8);
    }
  });
});
