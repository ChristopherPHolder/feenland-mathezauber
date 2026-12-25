import { describe, expect, it } from 'vite-plus/test';
import { NAP_SECONDS, napAt } from './robots-loader-world';

describe('the loading scene of The Sleepy Robots', () => {
  it('wakes the robot only while the part is in its place', () => {
    let awake = 0;
    for (let t = 0; t < NAP_SECONDS; t += 0.05) {
      const at = napAt(t);
      expect(at.way).toBeGreaterThanOrEqual(0);
      expect(at.way).toBeLessThanOrEqual(1);
      if (!at.awake) continue;
      awake++;
      expect(at.way).toBe(1);
      expect(at.turn).toBeCloseTo(0);
    }
    expect(awake * 0.05).toBeGreaterThan(NAP_SECONDS / 3);
    expect(napAt(1).way).toBeCloseTo(napAt(1 + NAP_SECONDS).way);
  });
});
