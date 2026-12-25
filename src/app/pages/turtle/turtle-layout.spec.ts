import { describe, expect, it } from 'vite-plus/test';
import { layoutFor, project, spotBox, spotUnder, trackInset } from './turtle-layout';
import { openShell, turtleStages } from './turtle-stages';

/** The boxes the scene gets on the devices we test. */
const BOXES = [
  { name: 'phone', width: 390, height: 440 },
  { name: 'small phone', width: 320, height: 250 },
  { name: 'phone on its side', width: 510, height: 270 },
  { name: 'smallest on its side', width: 320, height: 210 },
  { name: 'iPad', width: 768, height: 500 },
  { name: 'iPad on its side', width: 1024, height: 340 },
];

describe('where the shell lies on the screen', () => {
  for (const { name, width, height } of BOXES)
    for (const stage of turtleStages.filter((_, index) => [0, 4, 8, 11, 13].includes(index)))
      it(`shows the whole shell of level ${stage.stage} on a ${name}`, () => {
        const grid = openShell(stage);
        const at = layoutFor(width, height, grid, { timed: true, rival: !!stage.rival });
        const x = grid.cols / 2;
        const z = grid.rows / 2;
        for (const [px, pz] of [
          [-x, -z],
          [x, -z],
          [-x, z],
          [x, z],
        ] as const) {
          const point = project(at, px, 0, pz);
          expect(point.x).toBeGreaterThan(0);
          expect(point.x).toBeLessThan(width);
          expect(point.y).toBeGreaterThan(trackInset(height) - 1);
          expect(point.y).toBeLessThan(height);
        }
      });

  it('finds the spot under a finger', () => {
    const grid = openShell(turtleStages[0]!);
    const at = layoutFor(390, 440, grid);
    grid.spots.forEach((_, spot) => {
      const box = spotBox(at, spot);
      const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      expect(spotUnder(at, middle)).toBe(spot);
    });
    expect(spotUnder(at, { x: 2, y: 2 })).toBe(null);
  });
});
