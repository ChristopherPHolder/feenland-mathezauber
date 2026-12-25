import { describe, expect, it } from 'vite-plus/test';
import { gulpAt } from './picky-loader-world';

describe('the loading scene of The Picky Monsters', () => {
  it('has a bite that waits, flies in a bow and is gone', () => {
    const [waits, flies, gone] = [gulpAt(0.2), gulpAt(0.47), gulpAt(0.7)];
    expect(waits.size).toBe(1);
    expect(flies.x).toBeLessThan(waits.x);
    expect(flies.y).toBeGreaterThan(Math.max(waits.y, gone.y));
    expect(gone.size).toBe(0);
  });
  it('never jumps', () => {
    for (let share = 0; share < 0.99; share += 0.01) {
      const [a, b] = [gulpAt(share), gulpAt(share + 0.01)];
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(0.2);
    }
  });
});
