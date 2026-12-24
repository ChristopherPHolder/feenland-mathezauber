import { describe, expect, it } from 'vite-plus/test';
import { LEAF_SECONDS, leafState, TEAR_SECONDS } from './calendar-loader-world';

describe('the loading scene of the Calendar House', () => {
  it('shows a new day with every leaf', () => {
    expect(leafState(0)).toEqual({ day: 0, torn: 0 });
    expect(leafState(LEAF_SECONDS * 1.01).day).toBe(1);
    expect(leafState(-0.5)).toEqual({ day: 0, torn: 0 });
  });

  it('leaves a day time to be read before it is torn off', () => {
    expect(leafState(LEAF_SECONDS - TEAR_SECONDS - 0.01).torn).toBe(0);
    expect(leafState(LEAF_SECONDS - 0.001).torn).toBeCloseTo(1, 1);
    expect(LEAF_SECONDS - TEAR_SECONDS).toBeGreaterThan(0.5);
  });
});
