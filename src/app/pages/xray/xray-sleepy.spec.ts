import { describe, expect, it } from 'vite-plus/test';
import { doctorSpot, lidOf, lidPath, roomDark, tailGlow, wallLight } from './xray-sleepy';

const STEPS = [0, 0.1, 0.3, 0.5, 0.7, 0.9, 1];

describe('Doctor Glim gets tired', () => {
  it('bit by bit: heavier lids, a smaller tail light, less light on the wall', () => {
    STEPS.slice(1).forEach((now, n) => {
      const before = STEPS[n]!;
      expect(lidOf(now)).toBeGreaterThan(lidOf(before));
      expect(tailGlow(now).r).toBeLessThan(tailGlow(before).r);
      expect(tailGlow(now).alpha).toBeLessThan(tailGlow(before).alpha);
      expect(wallLight(now)).toBeLessThan(wallLight(before));
      expect(roomDark(now)).toBeGreaterThanOrEqual(roomDark(before));
    });
  });

  it('is wide awake without a clock', () => {
    expect(lidPath(0, 0, 2, lidOf(0))).toBe('');
    expect(roomDark(0)).toBe(0);
  });

  it('sinks from above the light to below it and never lies on it', () => {
    for (const side of [1, -1] as const)
      for (const r of [9, 14, 18]) {
        const way = STEPS.map((sleepy) => doctorSpot(r, sleepy, side, false));
        expect(way[0]![1]).toBeLessThan(-r * 0.6);
        expect(way.at(-1)![1]).toBeGreaterThan(r * 0.6);
        way.forEach(([x, y], n) => {
          expect(Math.hypot(x, y)).toBeCloseTo(r + 9);
          expect(Math.sign(x)).toBe(side);
          if (n) expect(y).toBeGreaterThan(way[n - 1]![1]);
        });
      }
  });
});
