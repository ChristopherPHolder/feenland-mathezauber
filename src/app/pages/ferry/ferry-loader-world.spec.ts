import { describe, expect, it } from 'vite-plus/test';
import { aboardAt } from './ferry-loader-world';

describe('the loading scene of the Penguin Ferry', () => {
  it('starts and ends on the floe, with everybody aboard in between', () => {
    for (const n of [0, 1, 2]) {
      expect(aboardAt(0, n)).toBe(0);
      expect(aboardAt(0.45, n)).toBe(1);
      expect(aboardAt(1, n)).toBe(0);
    }
  });
  it('lets them hop one after the other and never further than the seat', () => {
    for (let share = 0; share <= 1; share += 0.01) {
      const at = [0, 1, 2].map((n) => aboardAt(share, n));
      for (const one of at) {
        expect(one).toBeGreaterThanOrEqual(0);
        expect(one).toBeLessThanOrEqual(1);
      }
      if (share < 0.4) expect(at[0]).toBeGreaterThanOrEqual(at[2]!);
    }
  });
});
