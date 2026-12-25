import { describe, expect, it } from 'vite-plus/test';
import { dipAt } from './dive-loader-world';

describe('the loading scene of the Deep Dive', () => {
  it('goes down and up without a jump, and ends where it began', () => {
    let last = dipAt(0);
    for (let share = 0.01; share <= 1.0001; share += 0.01) {
      const now = dipAt(share);
      expect(Math.hypot(now.x - last.x, now.y - last.y)).toBeLessThan(0.08);
      last = now;
    }
    expect(last.y).toBeCloseTo(dipAt(0).y, 3);
  });
  it('stays beside the rope and in the picture', () => {
    for (let share = 0; share <= 1; share += 0.02) {
      const { x, y } = dipAt(share);
      expect(x - 1.2).toBeGreaterThan(-1.75);
      expect(x + 1.3).toBeLessThan(2.4);
      expect(y).toBeGreaterThan(0.3);
      expect(y).toBeLessThan(1.6);
    }
  });
});
