import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vite-plus/test';
import type { FairFrame } from './fair-frame';
import {
  BAG_TOP,
  CAMERA,
  cameraPlace,
  chartBoard,
  fieldSpot,
  guestSpot,
  packBalls,
  placeBags,
  placeDice,
  placeLantern,
  placeMenu,
  placeRosa,
  placeShelf,
  placeTubes,
  placeWheel,
  placeWish,
  project,
  stallFor,
  trackRoom,
} from './fair-layout';

/** The stall's box on the four devices the game is made for, and one before it is measured. */
const SIZES = [
  ['phone', 366, 434],
  ['phone sideways', 511, 260],
  ['tablet upright', 796, 726],
  ['tablet sideways', 1156, 498],
  ['unmeasured', 0, 0],
] as const;
const KINDS = ['word', 'more', 'bags', 'fill', 'wheel', 'dice', 'ways', 'count'] as const;

const CASES = SIZES.flatMap(([name, width, height]) =>
  [false, true].map((timed) => ({ name, width, height, timed })),
);

describe.each(CASES)('the stall on a $name (timed: $timed)', ({ width, height, timed }) => {
  const stall = stallFor(width, height, timed);
  const inside = (x: number, y: number) => {
    const at = project(stall, x, y);
    return at.x >= -1 && at.x <= stall.width + 1 && at.y >= -1 && at.y <= stall.height + 1;
  };

  it('keeps everything on the counter clear of the time track', () => {
    if (!timed) return;
    const room = trackRoom(stall.width, stall.height);
    expect(project(stall, 0, stall.top).y).toBeGreaterThan(room);
  });

  it('projects like the 3D camera', () => {
    const camera = new PerspectiveCamera(CAMERA.fov, stall.width / stall.height, 0.1, 200);
    const place = cameraPlace(stall);
    camera.position.set(place.x, place.y, place.z);
    camera.lookAt(0, stall.camera.y, 0);
    camera.updateMatrixWorld();
    for (const [x, y, z] of [
      [0, stall.camera.y, 0],
      [2, 3, 0],
      [-3, 1, 1.3],
      [4, 0, -12],
    ]) {
      const point = new Vector3(x, y, z).project(camera);
      const flat = project(stall, x, y, z);
      expect(flat.x).toBeCloseTo(((point.x + 1) / 2) * stall.width, 3);
      expect(flat.y).toBeCloseTo(((1 - point.y) / 2) * stall.height, 3);
    }
  });

  it('keeps bags, wheel and dice between the counter and the awning', () => {
    for (const count of [1, 2]) {
      const bags = placeBags(stall, count);
      expect(bags).toHaveLength(count);
      for (const { x, y, r } of bags) {
        expect(inside(x - r, y - r) && inside(x + r, y + r)).toBe(true);
        expect(y + r * BAG_TOP).toBeLessThanOrEqual(stall.top + 0.01);
      }
      for (const { x, y, r } of placeDice(stall, count))
        expect(inside(x - r, y - r) && inside(x + r, y + r)).toBe(true);
    }
    const wheel = placeWheel(stall);
    expect(inside(wheel.x - wheel.r, wheel.y - wheel.r)).toBe(true);
    expect(inside(wheel.x + wheel.r, wheel.y + wheel.r)).toBe(true);
  });

  it('gives every field of the wheel a 44 px target of its own', () => {
    const wheel = placeWheel(stall);
    for (const count of [4, 6, 8, 10]) {
      const spots = Array.from({ length: count }, (_, n) => fieldSpot(wheel, n, count));
      const next = Math.hypot(spots[1].x - spots[0].x, spots[1].y - spots[0].y) * stall.scale;
      expect(next, `${count} fields`).toBeGreaterThanOrEqual(44);
    }
  });

  it('stands the bars on the counter, clear of what they count', () => {
    for (const kind of KINDS.slice(0, 6))
      for (const count of kind === 'bags' ? [2] : [2, 3, 4]) {
        const tubes = placeTubes(stall, kind, count);
        const board = chartBoard(tubes);
        expect(tubes.high, kind).toBeGreaterThan(1.2);
        expect(tubes.floor + tubes.high).toBeLessThan(stall.top);
        expect(inside(board.x - board.width / 2, board.y)).toBe(true);
        expect(inside(board.x + board.width / 2, board.y)).toBe(true);
        for (let n = 1; n < count; n++)
          expect(tubes.xs[n] - tubes.xs[n - 1]).toBeGreaterThanOrEqual(tubes.width);
      }
  });

  it('has a place for everything on the shelf, none over another', () => {
    for (let count = 2; count <= 24; count++)
      for (const row of [false, true]) {
        const { cells } = placeShelf(stall, count, row);
        expect(cells).toHaveLength(count);
        const wide = row ? 1.5 : 0.9;
        cells.forEach((cell, n) => {
          expect(inside(cell.x - (cell.size * wide) / 2, cell.y - cell.size / 2)).toBe(true);
          expect(inside(cell.x + (cell.size * wide) / 2, cell.y + cell.size / 2)).toBe(true);
          expect(cell.y + cell.size / 2).toBeLessThanOrEqual(stall.top + 0.01);
          for (const other of cells.slice(n + 1))
            expect(
              Math.abs(cell.x - other.x) >= cell.size * wide ||
                Math.abs(cell.y - other.y) >= cell.size * 0.98,
            ).toBe(true);
        });
      }
    expect(placeMenu(stall, [3, 2, 2]).cells).toHaveLength(7);
  });

  it('keeps Rosa, the guests, the wish and the lantern on the picture', () => {
    for (const kind of KINDS) {
      for (const charting of [false, true]) {
        const rosa = placeRosa(stall, kind, charting);
        expect(inside(rosa.x, rosa.y + rosa.size)).toBe(true);
        // Her face stays under the awning.
        expect(rosa.y + rosa.size * 1.6, kind).toBeLessThan(stall.top);
      }
      for (let n = 0; n < 9; n++)
        expect(inside(guestSpot(stall, kind, n, 9, false).x, 0.5)).toBe(true);
      const wish = placeWish(stall, kind);
      expect(wish.width, kind).toBeGreaterThan(1.7);
      expect(inside(wish.x - wish.width / 2, wish.y)).toBe(true);
      expect(inside(wish.x + wish.width / 2, wish.y)).toBe(true);
      const lamp = placeLantern(stall, kind as FairFrame['kind']);
      expect(inside(lamp.x, lamp.y)).toBe(true);
    }
  });
});

describe('the balls in a bag', () => {
  it('all lie inside it, and none lies on another', () => {
    for (let count = 1; count <= 12; count++) {
      const { r, spots } = packBalls(count);
      expect(spots).toHaveLength(count);
      spots.forEach((spot, n) => {
        expect(Math.hypot(spot.x, spot.y), `${count} balls`).toBeLessThan(1 - r * 0.7);
        // Seen from the front a row may stand a little before the one under it.
        for (const other of spots.slice(n + 1))
          expect(Math.hypot(spot.x - other.x, spot.y - other.y)).toBeGreaterThan(r * 1.6);
      });
    }
  });
});
