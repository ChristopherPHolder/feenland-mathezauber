import { describe, expect, it } from 'vite-plus/test';
import {
  CELL,
  footInset,
  goodAt,
  layoutFor,
  project,
  type Shape,
  slotAt,
  standsAt,
  trackInset,
} from './farm-layout';
import { harvest } from './farm-rules';
import { farmStages } from './farm-stages';

const SIZES = [[768, 560], [1024, 640], [390, 470], [350, 260], [320, 190], [300, 150], [560, 260], [844, 330], [1366, 980]] as const; // prettier-ignore
const shapes = farmStages.map((stage): Shape => {
  const gives = harvest([...stage.herd, ...stage.stall.map(({ beast }) => beast)]);
  return {
    places: stage.places,
    trays: [stage.kind === 'match' ? 2 : 3, gives[1] ? 1 : 0, gives[2] ? 1 : 0],
    trucks: stage.kind === 'match' ? stage.trucks : 1,
    fox: stage.kind === 'match',
  };
});

describe('where everything stands on the farm', () => {
  it.each(SIZES)('fits into %i × %i, with and without the sun', (width, height) => {
    for (const shape of shapes)
      for (const timed of [false, true]) {
        const at = layoutFor(width, height, shape, { timed });
        const top = timed ? trackInset(width, height) : 0;
        for (const { x, z, w, d } of at.yards)
          for (const side of [-1, 1]) {
            const front = project(at, x + (side * w) / 2, 0, z + d / 2);
            const back = project(at, x + (side * w) / 2, 0, z - d / 2);
            for (const spot of [front, back]) {
              expect(spot.x).toBeGreaterThanOrEqual(0);
              expect(spot.x).toBeLessThanOrEqual(width);
              expect(spot.y).toBeGreaterThanOrEqual(top - 1);
            }
          }
        for (const tray of at.trays) {
          const { x, y } = project(at, tray.x, 0, tray.z);
          expect(x).toBeGreaterThan(0);
          expect(x).toBeLessThan(width);
          // The strip with the numbers has room below the trays.
          expect(y).toBeLessThanOrEqual(height - footInset(height) + 1);
        }
      }
  });
  it('has a place for every animal, and none lies on another', () => {
    for (const shape of shapes) {
      const [yard] = layoutFor(768, 560, shape).yards;
      expect(yard!.cols * yard!.rows).toBeGreaterThanOrEqual(shape.places);
      const spots = Array.from({ length: shape.places }, (_, n) => standsAt(yard!, n));
      spots.forEach((a, n) =>
        spots
          .slice(n + 1)
          .forEach((b) =>
            expect(Math.abs(a.x - b.x) + Math.abs(a.z - b.z)).toBeGreaterThan(CELL.d - 0.01),
          ),
      );
    }
  });
  it('lays the eggs in rows of five, and the eleventh into the next tray', () => {
    const at = layoutFor(768, 560, shapes[1]!);
    const [first, second] = at.trays;
    expect(goodAt(at, 0, 4)).toMatchObject(slotAt(first!, 4));
    expect(goodAt(at, 0, 5).z).toBeGreaterThan(goodAt(at, 0, 4).z);
    expect(goodAt(at, 0, 10)).toMatchObject(slotAt(second!, 0));
    // What no tray has room for lies on top.
    expect(goodAt(at, 0, 34).y).toBeGreaterThan(0);
  });
});
