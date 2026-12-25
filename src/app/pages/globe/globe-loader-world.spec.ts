import { describe, expect, it } from 'vite-plus/test';
import { balloonRound, ROUND_SECONDS } from './globe-loader-world';

describe('the loading scene of Around the World', () => {
  it('sends the balloon round and round, never through the globe', () => {
    for (let t = 0; t < 14; t += 0.25) {
      const at = balloonRound(t);
      expect(Math.hypot(at.x, at.z)).toBeGreaterThan(1.9);
      expect(balloonRound(t + ROUND_SECONDS).distanceTo(at)).toBeCloseTo(0);
    }
  });
});
