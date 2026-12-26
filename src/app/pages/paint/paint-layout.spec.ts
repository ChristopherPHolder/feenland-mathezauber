import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { cornerAt, drawnTo, oneOf, paintLayout, pointOn, streetAt } from './paint-layout';
import { entry, openStreets, startOf } from './paint-net';
import { paintStage, paintStages } from './paint-stages';

const SIZES = [
  [310, 180],
  [366, 400],
  [744, 540],
  [1000, 430],
  [480, 290],
  [330, 235],
] as const;
const TOWNS = paintStages.flatMap(({ townsOf }) => [1, 2].flatMap((seed) => townsOf(seeded(seed))));

describe('the places of a town', () => {
  it.each(SIZES)('fit into %i × %i', (width, height) => {
    for (const town of TOWNS)
      for (const timed of [false, true]) {
        const at = paintLayout(width, height, town, { timed });
        expect(at.unit).toBeGreaterThan(30);
        for (const { x, y } of at.corners) {
          expect(x - at.plaza).toBeGreaterThanOrEqual(0);
          expect(x + at.plaza).toBeLessThanOrEqual(width);
          expect(y - at.plaza).toBeGreaterThanOrEqual(at.top);
          expect(y + at.plaza).toBeLessThanOrEqual(height);
        }
      }
  });

  it.each(SIZES)('a finger finds every corner and every street in %i × %i', (width, height) => {
    for (const town of TOWNS) {
      const at = paintLayout(width, height, town);
      at.corners.forEach(({ x, y }, n) => expect(cornerAt(at, x, y)).toBe(n));
      const starts = town.starts.map((one) => one ?? 0);
      const now = { ...startOf({ ...town, choice: null }), at: starts };
      starts.forEach((from, truck) => {
        for (const n of openStreets(now, truck)) {
          const street = town.streets[n]!;
          const on = (t: number) =>
            pointOn(at, street, street.a === entry(town, n, from) ? t : 1 - t);
          const far = on(0.62);
          expect(streetAt(at, now, truck, far.x, far.y)).toBe(n);
          const way = Array.from({ length: 11 }, (_, k) => on(k / 10));
          expect(drawnTo(at, now, truck, way)).toBe(n);
          expect(drawnTo(at, now, truck, way.slice(0, 5))).toBeNull();
        }
      });
      for (const n of town.choice?.streets ?? []) {
        const { x, y } = pointOn(at, town.streets[n]!, 0.5);
        expect(oneOf(at, town, town.choice!.streets, x, y)).toBe(n);
      }
    }
  });

  it('lays a wide town on its side on an upright screen, but never a house', () => {
    const [house] = paintStage('paint-5')!.townsOf(seeded(1));
    for (const [width, height] of SIZES)
      expect(paintLayout(width, height, house!).turned).toBe(false);
    const wide = TOWNS.find(({ cols, rows, upright }) => cols > rows && !upright)!;
    expect(paintLayout(370, 560, wide).turned).toBe(true);
    expect(paintLayout(1000, 430, wide).turned).toBe(false);
  });
});
