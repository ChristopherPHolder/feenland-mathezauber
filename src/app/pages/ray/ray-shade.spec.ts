import { describe, expect, it } from 'vite-plus/test';
import { FURTHEST, reachOf, wallEdge } from './ray-shade';

describe('the shadow of the wall', () => {
  it('is out of the picture without a clock and covers all of it in the end', () => {
    for (const half of [2.6, 8]) {
      expect(reachOf(0, half) + FURTHEST).toBeLessThan(-half);
      expect(reachOf(1, half)).toBeGreaterThan(half);
      expect(reachOf(0.5, half)).toBeGreaterThan(reachOf(0.4, half));
    }
  });

  it('has an edge that runs along the whole wall and never back', () => {
    const edge = wallEdge(9);
    expect(edge[0]![1]).toBeLessThanOrEqual(-9);
    expect(edge.at(-1)![1]).toBeGreaterThanOrEqual(9);
    expect(edge.some(([out]) => out === FURTHEST)).toBe(true);
    expect(edge.every(([out]) => out >= 0)).toBe(true);
  });
});
