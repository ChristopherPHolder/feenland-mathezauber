import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { FLAT, rayLayout, targetAt, targetsOf } from './ray-layout';
import { boardsOf, rayStages } from './ray-stages';

const SIZES = [
  [310, 180],
  [366, 400],
  [744, 540],
  [1000, 430],
  [480, 290],
  [330, 235],
] as const;
const HALLS = rayStages.flatMap((stage) => [1, 2].flatMap((seed) => boardsOf(stage, seeded(seed))));

describe('the places of a hall', () => {
  it.each(SIZES)('fit into %i × %i', (width, height) => {
    for (const board of HALLS)
      // On a phone held sideways the time track is not in the scene.
      for (const timed of height < 300 ? [false] : [false, true]) {
        const at = rayLayout(width, height, board, { timed });
        expect(at.unit).toBeGreaterThan(28);
        for (const [x, y] of [
          [0, 0],
          [board.cols - 1, board.rows - 1],
        ] as const) {
          const place = at.place({ x, y });
          expect(place.x - at.unit / 2).toBeGreaterThanOrEqual(0);
          expect(place.x + at.unit / 2).toBeLessThanOrEqual(width);
          expect(place.y - (at.unit * FLAT) / 2).toBeGreaterThanOrEqual(at.top);
          expect(place.y + (at.unit * FLAT) / 2).toBeLessThanOrEqual(height);
        }
      }
  });

  it.each(SIZES)('a finger finds everything in %i × %i', (width, height) => {
    for (const board of HALLS) {
      const at = rayLayout(width, height, board);
      const targets = targetsOf(board);
      for (const target of targets) {
        const { x, y } = at.place(target);
        // On its foot as well as on its head
        expect(targetAt(at, targets, x, y)).toBe(target);
        expect(targetAt(at, targets, x, y - at.unit * 0.45)).toBe(target);
      }
      expect(targetAt(at, targets, -500, -500)).toBeNull();
    }
  });
});
