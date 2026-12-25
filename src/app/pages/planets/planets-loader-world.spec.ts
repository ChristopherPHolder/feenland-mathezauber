import { describe, expect, it } from 'vite-plus/test';
import { rideAt } from './planets-loader-world';

describe('the loading scene of The Runaway Planets', () => {
  it('lets a planet go round and round without leaving its path', () => {
    for (let t = 0; t < 12; t += 0.25) {
      const at = rideAt(2, 6, t);
      expect(at.length()).toBeCloseTo(2);
      expect(rideAt(2, 6, t + 6).distanceTo(at)).toBeCloseTo(0);
      expect(rideAt(2, 6, t + 1).distanceTo(at)).toBeGreaterThan(1);
    }
  });
});
