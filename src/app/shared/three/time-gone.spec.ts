import { describe, expect, it } from 'vite-plus/test';
import { followGone, goneOf, turnOf } from './time-gone';

describe('the time that is gone', () => {
  it('is nothing at the start and without a timer, and everything at the end', () => {
    expect(goneOf(null)).toBe(0);
    expect(goneOf(1)).toBe(0);
    expect(goneOf(0.25)).toBe(0.75);
    expect(goneOf(0)).toBe(1);
  });

  it('follows the clock, and runs back quicker', () => {
    let shown = 0;
    for (let n = 0; n < 300; n++) shown = followGone(shown, 0.5, 1 / 60, false);
    expect(shown).toBe(0.5);
    const on = followGone(0, 0.5, 0.1, false);
    const back = 0.5 - followGone(0.5, null, 0.1, false);
    expect(back).toBeGreaterThan(on);
  });

  it('rests at zero without a clock', () => {
    let shown = 1;
    for (let n = 0; n < 300; n++) shown = followGone(shown, null, 1 / 60, false);
    expect(shown).toBe(0);
  });

  it('steps with calm motion', () => {
    expect(followGone(0.2, 0.7, 0.01, true)).toBe(0.7);
    expect(followGone(0.7, null, 0.01, true)).toBe(0);
  });

  it('gives everything its turn: none at the start, all at the end', () => {
    for (const soft of [1, 3])
      for (let n = 0; n < 8; n++) {
        expect(turnOf(0, n, 8, soft)).toBe(0);
        expect(turnOf(1, n, 8, soft)).toBe(1);
      }
    const half = Array.from({ length: 9 }, (_, n) => turnOf(0.5, n, 9));
    expect(half.reduce((sum, one) => sum + one, 0)).toBeCloseTo(4.5);
    expect(turnOf(0.5, 1, 7, 2)).toBeGreaterThan(turnOf(0.5, 5, 7, 2));
  });
});
