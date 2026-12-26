import { describe, expect, it } from 'vite-plus/test';
import { cloverAt, CLOVERS, hareAt } from './wild-loader-world';

const shares = Array.from({ length: 401 }, (_, n) => n / 400);

describe('the loading scene of The Little Wilderness', () => {
  it('lets the hare hop to every clover, and never jump', () => {
    const way = shares.map(hareAt);
    for (const x of CLOVERS) expect(way.some((at) => at.x === x && at.y < 0.01)).toBe(true);
    for (const [n, { x }] of way.entries())
      if (n) expect(Math.abs(x - way[n - 1]!.x)).toBeLessThan(0.2);
  });
  it('lets every clover be eaten when the hare is there, and grow again', () => {
    for (const n of CLOVERS.keys()) {
      const sizes = shares.map((share) => cloverAt(n, share));
      expect(Math.min(...sizes)).toBeCloseTo(0);
      expect(sizes[0]).toBeCloseTo(sizes.at(-1)!);
      const there = shares.filter((share) => hareAt(share).x === CLOVERS[n]);
      expect(there.some((share) => cloverAt(n, share) < 0.02)).toBe(true);
    }
  });
});
