import { describe, expect, it } from 'vite-plus/test';
import { layoutFor, project } from './wash-layout';
import { behind, cloudColor, stormAt, sunAt } from './wash-storm';

const reach = (at: ReturnType<typeof layoutFor>, gone: number) =>
  Math.max(...stormAt(at, gone).map(({ x, size }) => x + size * 0.9));

describe('the rain that is on its way', () => {
  for (const [name, at] of [
    ['a phone', layoutFor(390, 780, 4, { timed: true })],
    ['a tablet', layoutFor(1180, 700, 4, { timed: true })],
  ] as const) {
    it(`leaves the sky clear while there is no clock, on ${name}`, () =>
      expect(stormAt(at, 0)).toEqual([]));

    it(`comes further all the time, on ${name}`, () => {
      const shares = [0.1, 0.3, 0.5, 0.7, 0.9];
      const far = shares.map((gone) => reach(at, gone));
      expect(far).toEqual([...far].sort((a, b) => a - b));
      expect(far[2]).toBeLessThan(sunAt(at).x + 1);
    });

    it(`covers the sun and the whole sky in the end, on ${name}`, () => {
      const half = at.width / 2 / at.scale;
      const puffs = stormAt(at, 1);
      for (const x of [-half, 0, sunAt(at).x, half])
        expect(puffs.some((one) => Math.abs(one.x - x) < one.size * 0.9)).toBe(true);
    });

    it(`puts what is far away where it shows, on ${name}`, () => {
      const place = { x: 2.5, y: at.top + 1 };
      const far = behind(place, -14);
      const [a, b] = [project(at, place.x, place.y), project(at, far.x, far.y, -14)];
      expect(b.x).toBeCloseTo(a.x, 5);
      expect(b.y).toBeCloseTo(a.y, 5);
    });
  }

  it('gets darker', () => {
    expect(cloudColor(0)).toBe('rgb(214, 224, 240)');
    expect(cloudColor(1)).toBe('rgb(104, 118, 160)');
  });
});
