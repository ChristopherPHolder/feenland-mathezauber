import { describe, expect, it } from 'vite-plus/test';
import { barGrowth, frogHop, LOOP_SECONDS } from './meadow-loader-world';

describe('meadow loader motion', () => {
  it('grows the bars one after another', () => {
    const at = LOOP_SECONDS * 0.32;
    expect(barGrowth(at, 0)).toBe(1);
    expect(barGrowth(at, 2)).toBe(0);
    expect(barGrowth(LOOP_SECONDS * 0.95, 2)).toBe(1);
  });

  it('hops the frog across and starts over', () => {
    expect(frogHop(0).x).toBe(-1);
    expect(frogHop(LOOP_SECONDS * 0.5).x).toBeCloseTo(0);
    expect(frogHop(LOOP_SECONDS * 0.125).y).toBeCloseTo(1);
    expect(barGrowth(LOOP_SECONDS * 1.01, 0)).toBe(0);
  });
});
