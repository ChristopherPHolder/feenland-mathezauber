import { describe, expect, it } from 'vite-plus/test';
import { glimAt, turnAt } from './xray-loader-world';

describe('the loading scene of The X-ray Clinic', () => {
  it('lets the firefly pass over every card, and begins again where it ended', () => {
    expect(glimAt(0)).toBeCloseTo(0);
    expect(glimAt(0.5)).toBeCloseTo(2);
    expect(glimAt(1)).toBeCloseTo(0);
  });
  it('turns every card to its photo and back, and never jumps', () => {
    for (const card of [0, 1, 2]) {
      const turns = Array.from({ length: 401 }, (_, n) => turnAt(card, n / 400));
      expect(Math.max(...turns), `card ${card}`).toBeCloseTo(1);
      expect(turns[0], `card ${card}`).toBeCloseTo(0);
      expect(turns.at(-1), `card ${card}`).toBeCloseTo(0);
      for (const [n, turn] of turns.entries())
        if (n) expect(Math.abs(turn - turns[n - 1]!), `card ${card}`).toBeLessThan(0.06);
    }
  });
});
