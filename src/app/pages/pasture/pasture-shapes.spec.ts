import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import {
  allCells,
  boxOf,
  cornerOnly,
  edgeCount,
  edgesOf,
  fenceLength,
  fenceOf,
  hasHole,
  homeFence,
  isOne,
  isRectangle,
  isRinged,
  longestRun,
  neighbours,
  nestIn,
  nooksIn,
  partsOf,
  placeOfEdge,
  pondsIn,
  shapeKey,
  sidesInTurn,
  sidesOf,
  trimmed,
  walkOrder,
  type Grid,
} from './pasture-shapes';
import { grow } from './pasture-tasks';

const grid: Grid = { cols: 6, rows: 5 };
/** A meadow drawn with # for grass. */
function draw(...lines: string[]): number[] {
  return lines.flatMap((line, row) =>
    [...line].flatMap((sign, col) => (sign === '#' ? [row * grid.cols + col] : [])),
  );
}
const RECT = draw('####', '####', '####');
const ELL = draw('#', '#', '####');
const RING = draw('###', '# #', '###');
const PLUS = draw(' #', '###', ' #');

describe('the fence of a meadow', () => {
  it('has one piece on every side where the grass ends', () => {
    expect(fenceLength(grid, [7])).toBe(4);
    expect(fenceLength(grid, RECT)).toBe(14);
    expect(fenceLength(grid, draw('######', '######'))).toBe(16);
    expect(fenceLength(grid, ELL)).toBe(14);
    expect(fenceLength(grid, PLUS)).toBe(12);
  });

  it('goes round a hole too, and leaves the pond open where a dragon drinks', () => {
    expect(fenceLength(grid, RING)).toBe(16);
    expect(fenceOf(grid, RING, [7])).toHaveLength(12);
  });

  it('gives every side a place of its own', () => {
    const places = Array.from({ length: edgeCount(grid) }, (_, edge) => placeOfEdge(grid, edge));
    expect(new Set(places.map(({ x, z }) => `${x} ${z}`)).size).toBe(edgeCount(grid));
    for (const cell of allCells(grid)) {
      const [back, right, front, left] = edgesOf(grid, cell).map((edge) => placeOfEdge(grid, edge));
      expect(front.z - back.z).toBe(1);
      expect(right.x - left.x).toBe(1);
      expect([back.across, right.across, front.across, left.across]).toEqual([
        true,
        false,
        true,
        false,
      ]);
    }
  });

  it('is walked piece after piece, each one touching the last', () => {
    for (const cells of [RECT, ELL, PLUS]) {
      const fence = fenceOf(grid, cells);
      const walk = walkOrder(grid, fence);
      expect(new Set(walk)).toEqual(new Set(fence));
      expect(walk).toHaveLength(fence.length);
      walk.forEach((edge, n) => {
        const a = placeOfEdge(grid, edge);
        const b = placeOfEdge(grid, walk[(n + 1) % walk.length]);
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThanOrEqual(1.001);
      });
    }
  });
});

describe('what a meadow is like', () => {
  it('knows its pieces, and that a corner is no way across', () => {
    const two = draw('##', '  ##');
    expect(isOne(grid, RECT)).toBe(true);
    expect(partsOf(grid, two)).toHaveLength(2);
    expect(cornerOnly(grid, two)).toBe(true);
    expect(cornerOnly(grid, draw('##', '', '  ##'))).toBe(false);
    expect(cornerOnly(grid, RECT)).toBe(false);
    expect(neighbours(grid, 5)).toEqual([11, 4]);
  });

  it('knows a rectangle and a hole', () => {
    expect(isRectangle(grid, RECT)).toBe(true);
    expect(isRectangle(grid, ELL)).toBe(false);
    expect(boxOf(grid, ELL)).toEqual({ col: 0, row: 0, wide: 4, high: 3 });
    expect(hasHole(grid, RING)).toBe(true);
    expect(hasHole(grid, ELL)).toBe(false);
    expect(isRinged(grid, RING, [7])).toBe(true);
    expect(isRinged(grid, ELL, [7])).toBe(false);
  });

  it('finds the run, the nest and the hiding places', () => {
    expect(longestRun(grid, draw('#####', '#'))).toEqual([0, 1, 2, 3, 4]);
    expect(longestRun(grid, draw('#', '#', '#', '#', '#'))).toHaveLength(5);
    expect(nestIn(grid, RECT)).toEqual([0, 1, 6, 7]);
    expect(nestIn(grid, ELL)).toEqual([]);
    expect(nooksIn(grid, ELL)).toEqual([0, 15]);
    expect(nooksIn(grid, RECT)).toEqual([]);
  });

  it('measures the straight sides', () => {
    const sides = sidesOf(grid, ELL);
    expect(sides.map(({ length }) => length).sort((a, b) => a - b)).toEqual([1, 1, 2, 3, 3, 4]);
    expect(sides.reduce((sum, { length }) => sum + length, 0)).toBe(fenceLength(grid, ELL));
    expect(sidesOf(grid, RECT)).toHaveLength(4);
  });

  it('walks the sides in turn, and the way back draws the same meadow', () => {
    // The sides alone are enough to work out how many tiles lie inside.
    for (let seed = 0; seed < 400; seed++) {
      const random = seeded(seed);
      const ground = { cols: 5, rows: 5 };
      const cells = grow(ground, [], 3 + (seed % 14), random() * 4 - 2, random)!;
      if (hasHole(ground, cells)) continue;
      const walk = sidesInTurn(ground, cells);
      expect(walk).toHaveLength(sidesOf(ground, cells).length);
      let [x, z, twice] = [0, 0, 0];
      for (const { way, length } of walk) {
        const [a, b] = [x + [1, 0, -1, 0][way] * length, z + [0, 1, 0, -1][way] * length];
        twice += x * b - a * z;
        [x, z] = [a, b];
      }
      expect([x, z]).toEqual([0, 0]);
      expect(twice / 2, JSON.stringify(cells)).toBe(cells.length);
    }
  });

  it('cuts a meadow out of its ground and knows it again when it is turned', () => {
    const small = trimmed(grid, draw('', '  #', '  #', '  ##'));
    expect(small).toEqual({ grid: { cols: 2, rows: 3 }, cells: [0, 2, 4, 5] });
    const key = shapeKey(small.grid, small.cells);
    expect(shapeKey(grid, draw('###', '#'))).toBe(key);
    expect(shapeKey(grid, draw('  #', '###'))).toBe(key);
    expect(shapeKey(grid, draw('####'))).not.toBe(key);
  });
});

describe('a finished meadow', () => {
  it('has water where its grass goes all the way round, and no fence there', () => {
    expect(pondsIn(grid, RING)).toEqual([{ col: 1, row: 1, wide: 1, high: 1 }]);
    expect(pondsIn(grid, draw('####', '#  #', '####'))).toEqual([
      { col: 1, row: 1, wide: 2, high: 1 },
    ]);
    expect(pondsIn(grid, ELL)).toEqual([]);
    expect(homeFence(grid, RING)).toHaveLength(12);
    expect(homeFence(grid, ELL)).toHaveLength(fenceLength(grid, ELL));
  });
});
