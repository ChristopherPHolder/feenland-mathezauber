import { describe, expect, it } from 'vite-plus/test';
import { RIM } from './robots-figure';
import { robotLayout, trackInset } from './robots-layout';
import { faceOf, shakesOf, stripeOf, sunOf, TALL, windowOf } from './robots-morning';
import { BELLIES } from './robots-stages';

/** The scene on a small phone, phones, a sideways phone and tablets. */
const SCREENS = [
  [320, 220],
  [366, 330],
  [366, 460],
  [500, 300],
  [744, 560],
  [1000, 440],
  [1160, 600],
] as const;
const TIMES = Array.from({ length: 21 }, (_, n) => n / 20);

describe('robots-morning', () => {
  it.each(SCREENS)('hangs the window beside the head on a screen of %i x %i', (w, h) => {
    for (const belly of BELLIES) {
      const at = robotLayout(w, h, belly, { timed: true });
      const { x, y, size } = windowOf(at, belly);
      expect(size).toBeGreaterThanOrEqual(32);
      expect(x - size / 2).toBeGreaterThanOrEqual(0);
      expect(x + size / 2).toBeLessThan(w / 2 - at.head * at.cell);
      expect(y - (size * TALL) / 2).toBeGreaterThanOrEqual(trackInset(h));
    }
  });

  it.each(SCREENS)('lets the light creep down to the face on %i x %i', (w, h) => {
    for (const belly of BELLIES) {
      const at = robotLayout(w, h, belly, { timed: true });
      const ways = TIMES.map((gone) => stripeOf(at, belly, gone));
      ways.slice(1).forEach(({ to }, n) => expect(to.y).toBeGreaterThan(ways[n]!.to.y));
      const last = ways.at(-1)!;
      expect(last.to.y).toBeCloseTo(faceOf(at, belly).y);
      // It never lies on the squares of the belly.
      expect(last.to.y + last.wide / 2).toBeLessThan(at.top - RIM * at.cell * 0.5);
    }
  });

  it('is a quiet night without a timer', () => {
    const [belly] = BELLIES;
    expect(stripeOf(robotLayout(366, 460, belly!), belly!, 0).strength).toBe(0);
    expect([sunOf(0), shakesOf(0)]).toEqual([0, 0]);
  });

  it('brings the sun up steadily and makes the clock shake more and more', () => {
    expect([0.1, 0.5, 0.9].map((gone) => Math.round(sunOf(gone) * 10))).toEqual([1, 5, 9]);
    expect(shakesOf(0.3)).toBe(0);
    expect(shakesOf(0.6)).toBeLessThan(shakesOf(0.8));
    expect([sunOf(1), shakesOf(1)]).toEqual([1, 1]);
  });
});
