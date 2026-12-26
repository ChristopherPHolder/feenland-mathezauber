import { describe, expect, it } from 'vite-plus/test';
import { DAY_SECONDS, dayAt, sunAt } from './museum-loader-world';

describe('the loading scene of The Time Museum', () => {
  it('goes from day to night and back to day', () => {
    expect(dayAt(0)).toBeCloseTo(1);
    expect(dayAt(DAY_SECONDS / 2)).toBeCloseTo(0);
    expect(dayAt(DAY_SECONDS)).toBeCloseTo(1);
    expect(sunAt(1)).toBeGreaterThan(sunAt(0));
  });
});
