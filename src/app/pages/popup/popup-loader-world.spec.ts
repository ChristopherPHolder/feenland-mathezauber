import { describe, expect, it } from 'vite-plus/test';
import { pageAt } from './popup-loader-world';

describe('the loading scene of The Pop-up Book', () => {
  it('turns a page, and then its landscape stands up', () => {
    expect(pageAt(0).turn).toBe(0);
    expect(pageAt(0).stands).toBeCloseTo(0);
    expect(pageAt(0.3).turn).toBe(1);
    expect(pageAt(0.7)).toEqual({ turn: 1, stands: 1 });
    expect(pageAt(1).stands).toBeCloseTo(0);
  });
  it('never jumps', () => {
    for (let share = 0; share < 0.995; share += 0.005) {
      const [a, b] = [pageAt(share), pageAt(share + 0.005)];
      expect(Math.abs(a.turn - b.turn)).toBeLessThan(0.1);
      expect(Math.abs(a.stands - b.stands)).toBeLessThan(0.12);
    }
  });
});
