import { describe, expect, it } from 'vite-plus/test';
import { flowersOf } from './jam-frame';
import { flowerAt, lengthOf, RIM } from './jam-layout';
import { bitesOf, snailWay } from './jam-snail-way';
import { jamStages } from './jam-stages';
import { readLeaf } from './jam-leaf';

const leaves = jamStages.flatMap(({ jams }) =>
  Object.values(jams).flatMap((plans) => plans.map(readLeaf)),
);

describe('the way of the snail', () => {
  it('runs along the edge, never over the cells, and ends just before the flower', () => {
    for (const leaf of leaves) {
      const way = snailWay(leaf);
      for (const { x, z } of way)
        expect(Math.max(Math.abs(x) - leaf.cols / 2, Math.abs(z) - leaf.rows / 2)).toBeGreaterThan(
          -0.35,
        );
      const rosa = flowersOf(leaf).find(({ id }) => id === 'A');
      const end = way.at(-1)!;
      if (!rosa) continue;
      const flower = flowerAt(leaf, rosa);
      expect(end.z).toBeGreaterThan(flower.z + 0.3);
      expect(Math.hypot(end.x - flower.x, end.z - flower.z)).toBeLessThan(1.6);
    }
  });
  it('is long enough to see the snail getting on, from the left to the right', () => {
    for (const leaf of leaves) {
      const way = snailWay(leaf);
      expect(way[0]!.x).toBeLessThan(-leaf.cols / 2 + 0.3);
      expect(lengthOf(way)).toBeGreaterThan(leaf.cols);
      way.slice(1).forEach(({ x }, n) => expect(x).toBeGreaterThanOrEqual(way[n]!.x - 1e-9));
    }
  });
  it('leaves its bites on the edge', () => {
    for (const leaf of leaves)
      for (const [x, z, r] of bitesOf(leaf)) {
        const beside = Math.max(Math.abs(x) - leaf.cols / 2, Math.abs(z) - leaf.rows / 2);
        expect(beside + RIM).toBeGreaterThan(0);
        expect(r).toBeLessThan(RIM + 0.05);
      }
  });
});
