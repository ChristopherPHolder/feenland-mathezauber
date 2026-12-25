import { describe, expect, it } from 'vite-plus/test';
import { flightAt } from './carpet-loader-world';

describe('the loading scene of the Flying Carpets', () => {
  it('flies a round that ends where it began, without a jump', () => {
    let last = flightAt(0);
    for (let share = 0.01; share <= 1.0001; share += 0.01) {
      const now = flightAt(share);
      expect(Math.hypot(now.x - last.x, now.y - last.y, now.z - last.z)).toBeLessThan(0.15);
      last = now;
    }
    expect(last.x).toBeCloseTo(flightAt(0).x, 3);
  });
  it('stays over the clouds and in the picture', () => {
    for (let share = 0; share <= 1; share += 0.02) {
      const { x, y } = flightAt(share);
      expect(Math.abs(x)).toBeLessThanOrEqual(1.3);
      expect(y).toBeGreaterThan(0.7);
    }
  });
});
