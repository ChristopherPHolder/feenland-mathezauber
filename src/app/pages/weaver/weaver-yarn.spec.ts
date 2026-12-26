import { describe, expect, it } from 'vite-plus/test';
import { loomFor } from './weaver-layout';
import { slack, yarnAt } from './weaver-yarn';

describe('the ball of yarn under the loom', () => {
  for (const [name, loom] of [
    ['a phone', loomFor(390, 620)],
    ['a tablet', loomFor(1180, 560)],
  ] as const) {
    it(`rolls on and gets smaller all the time on ${name}`, () => {
      const seen = [0, 0.1, 0.3, 0.5, 0.7, 0.9, 1].map((gone) => yarnAt(loom, gone));
      seen.slice(1).forEach((one, n) => {
        expect(one.x).toBeGreaterThan(seen[n]!.x);
        expect(one.radius).toBeLessThan(seen[n]!.radius);
      });
      expect(seen.at(-1)!.radius).toBe(0);
    });

    it(`stays between the posts on ${name}`, () => {
      const [start, end] = [yarnAt(loom, 0), yarnAt(loom, 1)];
      expect(start.from).toBeGreaterThan(-loom.inner / 2);
      expect(end.x).toBeLessThan(loom.inner / 2);
    });
  }

  it('keeps the thread above the ground', () => {
    for (let x = -6; x < 6; x += 0.1) expect(slack(x)).toBeGreaterThan(0);
  });
});
