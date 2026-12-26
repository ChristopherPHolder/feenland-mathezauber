import { describe, expect, it } from 'vite-plus/test';
import {
  beaches,
  beachHigh,
  edgeAt,
  PEBBLES,
  POOL_EDGE,
  poolOf,
  shoreAt,
  shoreDeep,
  waterLeft,
} from './wild-heat';
import { DEPTH, RISE, wildLayout } from './wild-layout';

const SIZES = [
  [390, 420],
  [768, 520],
  [740, 690],
  [560, 260],
] as const;

describe('the heat of the day', () => {
  it('leaves less and less of the pool, but always a puddle', () => {
    expect(waterLeft(0)).toBe(1);
    expect(waterLeft(0.5)).toBeLessThan(waterLeft(0.4));
    expect(waterLeft(1)).toBeGreaterThan(0.1);
  });

  it('has a pool in front of everybody and in the picture, on every device', () => {
    for (const [width, height] of SIZES) {
      const at = wildLayout(width, height, { tiers: 3, timed: true });
      const { z, rx, rz } = poolOf(at);
      expect(z - rz).toBeGreaterThan(DEPTH / 2);
      expect(rx * at.scale).toBeLessThan(width / 2);
    }
    expect(POOL_EDGE.every(([x, z]) => Math.hypot(x, z) <= 1)).toBe(true);
    expect(PEBBLES.every(([x, z]) => Math.hypot(x, z) < 0.9)).toBe(true);
  });

  it('lets the shore come nearer and never under anybody', () => {
    for (const [width, height] of SIZES) {
      const deep = shoreDeep(wildLayout(width, height, { tiers: 3, timed: true }));
      for (let x = -6; x <= 6; x += 0.5) {
        expect(shoreAt(x, 0, deep)).toBeGreaterThan(DEPTH / 2 + deep);
        expect(shoreAt(x, 0.9, deep)).toBeLessThanOrEqual(shoreAt(x, 0.5, deep));
        expect(shoreAt(x, 1, deep)).toBeGreaterThanOrEqual(DEPTH / 2 + 0.1);
      }
    }
  });

  it('has a beach at the foot of the steps in the water, never as high as the step', () => {
    expect(beaches([true, true, false, false])).toEqual([1, 2]);
    expect(beaches([false, false, false])).toEqual([]);
    expect(beachHigh(0)).toBe(0);
    for (let x = -8; x <= 8; x += 0.1) expect(beachHigh(1) * edgeAt(x)).toBeLessThan(RISE - 0.15);
  });
});
