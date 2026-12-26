import { describe, expect, it } from 'vite-plus/test';
import { cloudFront, leftOf, lightLeft, LIGHTS, lightSpots } from './ball-cloud-way';
import { ballLayout, MOON } from './ball-layout';

const at = ballLayout(390, 500, { places: 9, want: 3, rival: false, timed: true });
const steps = Array.from({ length: 21 }, (_, n) => n / 20);

describe('the cloud over the moon', () => {
  it('covers the same piece of the moon every second', () => {
    for (const gone of steps) {
      const front = cloudFront(gone, at) + 0.35 - gone * 0.6;
      expect(leftOf(front / MOON)).toBeCloseTo(gone, 2);
    }
  });
  it('begins beside the moon and ends beyond it', () => {
    expect(cloudFront(0, at)).toBeLessThan(-MOON);
    expect(cloudFront(1, at)).toBeGreaterThan(MOON);
    steps
      .slice(1)
      .forEach((gone, n) =>
        expect(cloudFront(gone, at)).toBeGreaterThan(cloudFront(steps[n]!, at)),
      );
  });
  it('is out of the picture without a clock', () => {
    expect(cloudFront(null, at) * at.cell + at.cx).toBeLessThan(-40);
  });
  it('puts the lights out one after the other', () => {
    const lit = (gone: number | null) =>
      lightSpots(at).filter((_, n) => lightLeft(n, gone) > 0).length;
    expect(lit(null)).toBe(LIGHTS);
    expect(lit(0)).toBe(LIGHTS);
    expect(lit(0.5)).toBe(LIGHTS / 2);
    expect(lit(1)).toBe(0);
  });
});
