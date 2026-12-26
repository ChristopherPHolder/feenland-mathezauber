import { describe, expect, it } from 'vite-plus/test';
import { risesAt } from './snores';

describe('the letters over a sleeper', () => {
  it('rise, and are gone at both ends of their way', () => {
    const way = Array.from({ length: 26 }, (_, n) => risesAt(n * 0.1, 0, false));
    expect(way[0]!.size).toBeLessThan(0.05);
    expect(way.at(-1)!.size).toBeLessThan(0.05);
    way.slice(1).forEach(({ up }, n) => expect(up).toBeGreaterThan(way[n]!.up));
    expect(Math.max(...way.map(({ size }) => size))).toBeGreaterThan(0.6);
  });

  it('stand still, and can be seen, with calm motion', () => {
    for (const k of [0, 1]) {
      expect(risesAt(0, k, true)).toEqual(risesAt(7.3, k, true));
      expect(risesAt(0, k, true).size).toBeGreaterThan(0.4);
    }
  });
});
