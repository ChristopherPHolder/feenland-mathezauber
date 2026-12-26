import { describe, expect, it } from 'vite-plus/test';
import { followGone, goneOf, turnOf } from './time-gone';

describe('the time that has gone', () => {
  it('is nothing at the start and without a timer, and everything at the end', () => {
    expect(goneOf(null)).toBe(0);
    expect(goneOf(1)).toBe(0);
    expect(goneOf(0.25)).toBe(0.75);
    expect(goneOf(0)).toBe(1);
  });

  it('goes back faster than it runs out, and comes to rest', () => {
    expect(1 - followGone(1, 0, 0.1, false)).toBeGreaterThan(followGone(0, 1, 0.1, false));
    let now = 1;
    for (let n = 0; n < 200; n++) now = followGone(now, 0, 1 / 60, false);
    expect(now).toBe(0);
    expect(followGone(0, 0.6, 0.01, true)).toBe(0.6);
  });

  it('gives every one of a row its turn', () => {
    for (const overlap of [0, 1, 2.5]) {
      for (let n = 0; n < 7; n++) {
        expect(turnOf(0, n, 7, overlap)).toBe(0);
        expect(turnOf(1, n, 7, overlap)).toBeCloseTo(1);
      }
      expect(turnOf(0.5, 1, 7, overlap)).toBeGreaterThan(turnOf(0.5, 5, 7, overlap));
    }
    expect(turnOf(0.5, 3, 7)).toBeCloseTo(0.5);
  });
});
