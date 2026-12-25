import { describe, expect, it } from 'vite-plus/test';
import { HUMP_SECONDS, humpAt } from './jam-loader-world';

describe('the loading scene of Caterpillar Jam', () => {
  it('sends one hump from the tail to the head, again and again', () => {
    const highest = (t: number) =>
      [0, 1, 2, 3, 4].reduce((top, part) => (humpAt(part, t) > humpAt(top, t) ? part : top), 0);
    const tail = Array.from({ length: 41 }, (_, n) => (n / 40) * HUMP_SECONDS);
    // Every part comes up, and never below the twig.
    for (let part = 0; part < 5; part++) {
      const heights = tail.map((t) => humpAt(part, t));
      expect(Math.max(...heights)).toBeGreaterThan(0.3);
      expect(Math.min(...heights)).toBe(0);
      expect(humpAt(part, 0.4)).toBeCloseTo(humpAt(part, 0.4 + HUMP_SECONDS));
    }
    const early = HUMP_SECONDS * 0.3;
    expect(highest(early)).toBeLessThan(highest(HUMP_SECONDS * 0.7));
  });
});
