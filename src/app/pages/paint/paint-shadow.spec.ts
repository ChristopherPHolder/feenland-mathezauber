import { describe, expect, it } from 'vite-plus/test';
import { dropsAt, frontAt, shadowOutline } from './paint-shadow';

describe('the shadow of the rain cloud', () => {
  const edge = (cloud: number) => {
    const out = shadowOutline(900, 500, 100).slice(0, -2);
    const xs = out.map(([x]) => x + frontAt(cloud, 0, 400, 100));
    return [Math.min(...xs), Math.max(...xs)] as const;
  };
  it('is not there at first and over everything at the end', () => {
    expect(edge(0)[1]).toBeLessThan(0);
    expect(edge(1)[0]).toBeGreaterThan(399);
  });
  it('comes over the town at one speed', () => {
    const way = [0, 0.25, 0.5, 0.75, 1].map((cloud) => frontAt(cloud, 0, 400, 100));
    const steps = way.slice(1).map((x, n) => x - way[n]!);
    for (const step of steps) expect(step).toBeCloseTo(steps[0]!);
  });
  it('covers the picture from top to bottom', () => {
    const ys = shadowOutline(900, 500, 100).map(([, y]) => y);
    expect(Math.min(...ys)).toBeLessThan(0);
    expect(Math.max(...ys)).toBeGreaterThan(500);
  });
  it('lets the first drops fall late, and all when the time is up', () => {
    expect(dropsAt(0.5, 100)).toBe(0);
    expect(dropsAt(0.9, 100)).toBeGreaterThan(20);
    expect(dropsAt(1, 100)).toBe(100);
  });
});
