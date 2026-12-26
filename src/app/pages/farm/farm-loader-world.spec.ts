import { describe, expect, it } from 'vite-plus/test';
import { HENS, layAt, ROUND } from './farm-loader-world';

describe('the loading scene of The Growing Farm', () => {
  it('lets one hen after the other lay an egg, and starts again', () => {
    const eggs = (t: number) =>
      Array.from({ length: HENS }, (_, n) => layAt(n, t).egg).filter((size) => size > 0.5).length;
    expect(eggs(0)).toBe(0);
    let before = 0;
    for (let t = 0; t < ROUND - 0.4; t += 0.05) {
      expect(eggs(t)).toBeGreaterThanOrEqual(before);
      before = eggs(t);
    }
    expect(before).toBe(HENS);
    expect(eggs(ROUND + 0.01)).toBe(0);
  });
  it('only ever has one hen hopping', () => {
    for (let t = 0; t < ROUND; t += 0.05)
      expect(
        Array.from({ length: HENS }, (_, n) => layAt(n, t).hop).filter(Boolean).length,
      ).toBeLessThanOrEqual(1);
  });
});
