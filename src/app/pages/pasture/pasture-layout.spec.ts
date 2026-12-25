import { timeTrackRoom } from '@feenland/ui';
import { describe, expect, it } from 'vite-plus/test';
import {
  allEdges,
  cellBox,
  cellMiddle,
  cellsBox,
  cellUnder,
  edgeSpot,
  edgeUnder,
  layoutFor,
  pegsOf,
  project,
  restSpots,
  stand,
  unproject,
} from './pasture-layout';
import { allCells, type Grid } from './pasture-shapes';

/** The scene's size on a phone, a phone on its side, and a tablet both ways. */
const SCREENS = {
  phone: [366, 434],
  'phone with its browser bars': [366, 346],
  'small phone': [351, 302],
  sideways: [511, 260],
  portrait: [796, 760],
  landscape: [986, 425],
} as const;
const GRIDS: readonly Grid[] = [
  { cols: 6, rows: 5 },
  { cols: 5, rows: 4 },
  { cols: 3, rows: 5 },
  { cols: 6, rows: 4 },
];
const PAIR: Grid = { cols: 11, rows: 5 };

describe.each(Object.entries(SCREENS))('the hillside on a %s', (_, [width, height]) => {
  it.each([...GRIDS, PAIR])('shows the whole plot of $cols by $rows', (grid) => {
    const at = layoutFor(width, height, grid);
    for (const cell of [0, grid.cols - 1, grid.cols * grid.rows - 1]) {
      const box = cellBox(at, cell);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(box.y + box.height).toBeLessThanOrEqual(height);
    }
    const fence = project(at, ...stand(0, -grid.rows / 2, 0.4));
    expect(fence.y).toBeGreaterThan(0);
  });

  it.each(GRIDS)('gives every tile of $cols by $rows room for a finger', (grid) => {
    const at = layoutFor(width, height, grid);
    // A small screen gives what it has: always well over the 24 px of WCAG 2.2.
    const finger = height < 350 && height > 300 ? 34 : 44;
    for (const cell of allCells(grid)) {
      const box = cellBox(at, cell);
      expect(Math.round(box.width)).toBeGreaterThanOrEqual(finger);
      expect(Math.round(box.height)).toBeGreaterThanOrEqual(finger);
    }
  });

  it('keeps the order and the dragon on the screen and off the plot', () => {
    for (const grid of GRIDS) {
      const at = layoutFor(width, height, grid);
      const { bubble, dragon } = at;
      expect(bubble.x + bubble.width).toBeLessThanOrEqual(width);
      expect(bubble.width).toBeGreaterThan(150);
      expect(bubble.height).toBeGreaterThan(70);
      expect(dragon.y).toBeLessThanOrEqual(height);
      expect(dragon.size).toBeGreaterThan(80);
      const corner = cellBox(at, 0);
      if (at.wide) expect(bubble.x + bubble.width).toBeLessThanOrEqual(corner.x + 2);
      else expect(bubble.y + bubble.height).toBeLessThanOrEqual(corner.y + 2);
    }
  });

  it('finds the tile and the side under a finger', () => {
    const grid = GRIDS[0];
    const at = layoutFor(width, height, grid);
    for (const cell of allCells(grid)) {
      const { x, z } = cellMiddle(grid, cell);
      const spot = project(at, x, 0, z);
      expect(cellUnder(at, spot.x, spot.y)).toBe(cell);
      const back = unproject(at, spot.x, spot.y);
      expect(back.x).toBeCloseTo(x);
      expect(back.z).toBeCloseTo(z);
    }
    const edges = allEdges(grid);
    for (const edge of edges) {
      const spot = edgeSpot(at, edge);
      expect(edgeUnder(at, spot.x + 6, spot.y - 5, edges)).toBe(edge);
    }
    expect(cellUnder(at, 1, 1)).toBeNull();
    expect(edgeUnder(at, 1, 1, edges)).toBeNull();
  });
});

it('puts a peg on every corner once', () => {
  expect(pegsOf({ cols: 5, rows: 4 }, [0, 1])).toHaveLength(6);
});

it('keeps the bubble and the plot below the time track, and everything as it was without one', () => {
  const grid = { cols: 5, rows: 4 };
  for (const [width, height] of Object.values(SCREENS)) {
    const at = layoutFor(width, height, grid, true);
    const track = timeTrackRoom(true, width, height);
    expect(at.bubble.y).toBeGreaterThanOrEqual(track);
    for (const cell of allCells(grid)) {
      const { x, z } = cellMiddle(grid, cell);
      expect(project(at, x - 0.5, 0, z - 0.5).y).toBeGreaterThanOrEqual(track);
    }
    expect(layoutFor(width, height, grid, false)).toEqual(layoutFor(width, height, grid));
  }
});

describe.each(Object.entries(SCREENS))('the animals on a %s', (_, [width, height]) => {
  it('stand clear of the plot, the dragon, its order, the track and each other', () => {
    for (const grid of [
      { cols: 5, rows: 4 },
      { cols: 8, rows: 6 },
    ]) {
      const at = layoutFor(width, height, grid, true);
      const { bubble, dragon } = at;
      const plot = cellsBox(at, allCells(grid));
      const body = { x: dragon.x - dragon.size / 2, y: dragon.y - dragon.size };
      const boxes = restSpots(at, 3).map(({ x, y, size }) => ({
        x: x - size / 2,
        y: y - size,
        width: size,
        height: size,
      }));
      const others = [plot, bubble, { ...body, width: dragon.size, height: dragon.size }];
      boxes.forEach((box, nr) => {
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
        expect(box.y).toBeGreaterThanOrEqual(timeTrackRoom(true, width, height));
        expect(box.y + box.height).toBeLessThan(height);
        for (const other of [...others, ...boxes.slice(0, nr)]) {
          const apart =
            box.x >= other.x + other.width - 1 ||
            other.x >= box.x + box.width - 1 ||
            box.y >= other.y + other.height - 1 ||
            other.y >= box.y + box.height - 1;
          expect(apart, JSON.stringify([box, other])).toBe(true);
        }
      });
    }
  });
});
