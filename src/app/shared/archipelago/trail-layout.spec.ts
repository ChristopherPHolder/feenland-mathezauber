import { describe, expect, it } from 'vite-plus/test';
import { reach } from './island';
import { trailLayout, type TrailShape } from './trail-layout';

describe('trailLayout', () => {
  it.each<TrailShape>(['tall', 'low', 'climb'])(
    'keeps the islands of a %s trail apart',
    (shape) => {
      const { islands, path } = trailLayout(['meadow', 'bakery', 'scales', 'book'], shape);
      expect(path).toHaveLength(4);
      islands.forEach((island, index) => {
        expect(reach(island, path[index]!.x, path[index]!.z)).toBeLessThan(1);
        const next = islands[index + 1];
        if (!next) return;
        // Halfway to the next island there is water.
        const x = (island.x + next.x) / 2;
        const z = (island.z + next.z) / 2;
        expect(Math.min(reach(island, x, z), reach(next, x, z))).toBeGreaterThan(1);
      });
    },
  );
});
