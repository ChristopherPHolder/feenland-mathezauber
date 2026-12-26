import { describe, expect, it } from 'vite-plus/test';
import { dripLength, waxLeft } from './candle-wax';

const steps = Array.from({ length: 21 }, (_, n) => n / 20);

describe('a candle that burns down', () => {
  it('gets shorter all the time and leaves a stump', () => {
    expect(waxLeft(0)).toBe(1);
    steps.slice(1).forEach((gone, n) => expect(waxLeft(gone)).toBeLessThan(waxLeft(steps[n]!)));
    expect(waxLeft(1)).toBeGreaterThan(0.05);
    expect(waxLeft(1)).toBeLessThan(0.2);
  });

  it('lets one drip run after the other, and none below the foot', () => {
    expect(dripLength(0.3, 0)).toBeGreaterThan(dripLength(0.3, 3));
    for (const gone of steps)
      for (let n = 0; n < 6; n++) expect(dripLength(gone, n)).toBeLessThanOrEqual(waxLeft(gone));
  });
});
