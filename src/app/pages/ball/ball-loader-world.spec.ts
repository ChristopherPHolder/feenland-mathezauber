import { describe, expect, it } from 'vite-plus/test';
import { ROUND_SECONDS, roundAt } from './ball-loader-world';

describe('the loading scene of The Butterfly Ball', () => {
  it('has three who dance round the moon and never bump into each other', () => {
    for (let t = 0; t < ROUND_SECONDS; t += 0.05) {
      const three = [0, 1, 2].map((n) => roundAt(n, t));
      three.forEach((a, n) => {
        const b = three[(n + 1) % 3]!;
        expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeGreaterThan(0.5);
        const next = roundAt(n, t + 0.05);
        expect(Math.hypot(a.x - next.x, a.y - next.y, a.z - next.z)).toBeLessThan(0.2);
      });
    }
  });
  it('comes round without a jump', () => {
    for (const n of [0, 1, 2]) {
      expect(roundAt(n, ROUND_SECONDS).x).toBeCloseTo(roundAt(n, 0).x);
      expect(roundAt(n, ROUND_SECONDS).z).toBeCloseTo(roundAt(n, 0).z);
    }
  });
});
