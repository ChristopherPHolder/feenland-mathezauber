import { describe, expect, it } from 'vite-plus/test';
import { PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { trackInset } from './glass-frame';
import { heldAgainst } from './solid-picture';
import {
  PART_KINDS,
  partCount,
  printsOf,
  reachOf,
  SOLID_IDS,
  SOLIDS,
  type V3,
} from './solid-shapes';
import { COUNTED } from './solid-tasks';
import {
  DEG,
  edgeGrips,
  lensAt,
  nearestRest,
  type Placed,
  partSpots,
  partUnder,
  project,
  restTurn,
  shelfLayout,
  SOLID_FOV,
  soloLayout,
  sortLayout,
  solidParts,
} from './solid-view';

/** The stage as the game lays it out: tablets both ways, phones, a phone held sideways. */
const STAGES = [
  [736, 700],
  [572, 530],
  [355, 390],
  [355, 285],
  [345, 215],
] as const;
const RESTS = [0, 1, 2, 3].flatMap((quarter) => [false, true].map((below) => ({ quarter, below })));

const placed = (width: number, height: number, id: (typeof COUNTED)[number], rest: number) => {
  const layout = soloLayout(width, height, id);
  const { quarter, below } = RESTS[rest]!;
  const at: Placed = { ...layout.at, size: layout.size, ...restTurn(quarter, below) };
  return { lens: layout.lens, at };
};

describe('how a solid shows', () => {
  it('puts every point on the pixel where the 3D camera puts it', () => {
    const [width, height] = [600, 400];
    const lens = lensAt({ x: 250, y: 170 }, height);
    const at: Placed = { x: 330, y: 210, size: 120, yaw: 0.7, pitch: -0.4 };
    // The camera of the 3D world, in units of one pixel, its eye in front of the lens point.
    const camera = new PerspectiveCamera(SOLID_FOV, width / height, 1, 1e5);
    camera.position.set(0, 0, lens.far);
    camera.updateMatrixWorld();
    camera.setViewOffset(width, height, width / 2 - lens.x, height / 2 - lens.y, width, height);
    const turn = new Quaternion()
      .setFromAxisAngle(new Vector3(1, 0, 0), at.pitch)
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), at.yaw));
    for (const point of SOLIDS.brick.body!.corners) {
      const world = new Vector3(...(point as [number, number, number]))
        .applyQuaternion(turn)
        .multiplyScalar(at.size)
        .add(new Vector3(at.x - lens.x, lens.y - at.y, 0))
        .project(camera);
      const here = project(lens, at, point);
      expect(((world.x + 1) / 2) * width).toBeCloseTo(here.x, 3);
      expect(((1 - world.y) / 2) * height).toBeCloseTo(here.y, 3);
    }
  });

  it('shows every part of every solid from one side or another, but never all at once', () => {
    for (const id of COUNTED)
      for (const kind of PART_KINDS) {
        const all = partCount(id, kind)!;
        const seen = RESTS.map((rest) => solidParts(id, kind, rest));
        expect(new Set(seen.flat()).size).toBe(all);
        for (const parts of seen) expect(parts.length).toBeGreaterThan(0);
        // Something is always hidden, so a child has to turn the glass.
        if (id !== 'pyramid') for (const parts of seen) expect(parts.length).toBeLessThan(all);
      }
  });

  it('gives every part in view a fingertip of room, inside the stage, at every size', () => {
    for (const [width, height] of STAGES)
      for (const id of COUNTED)
        RESTS.forEach((_, rest) => {
          const { lens, at } = placed(width, height, id, rest);
          const grips = edgeGrips(lens, at, id);
          for (const kind of PART_KINDS) {
            const spots = partSpots(lens, at, id, kind, grips).filter((spot) => spot.inView);
            for (const { at: spot } of spots) {
              expect(spot.x).toBeGreaterThan(0);
              expect(spot.y).toBeGreaterThan(0);
              expect(spot.x).toBeLessThan(width);
              expect(spot.y).toBeLessThan(height);
            }
            spots.forEach((a, i) =>
              spots.slice(i + 1).forEach((b) => {
                const apart = Math.max(Math.abs(a.at.x - b.at.x), Math.abs(a.at.y - b.at.y));
                const where = `${id} ${kind} ${a.index}/${b.index} at ${width}x${height}`;
                // 44 px, and on the lowest phone stages never less than the 24 px of WCAG AA.
                expect(apart, where).toBeGreaterThanOrEqual(height > 380 ? 44 : 24);
              }),
            );
          }
        });
  });

  it('reads a finger as the part that is asked for when it is close, else as what it is on', () => {
    const { lens, at } = placed(572, 530, 'cube', 0);
    const [corner] = partSpots(lens, at, 'cube', 'corner').filter((spot) => spot.inView);
    const beside = { x: corner!.at.x + 12, y: corner!.at.y + 8 };
    const under = (asked: 'corner' | 'edge' | 'face', finger = beside) =>
      partUnder(lens, at, 'cube', asked, finger);
    expect(under('corner')).toEqual({ kind: 'corner', index: corner!.index });
    expect(under('edge')?.kind).toBe('edge');
    const [face] = partSpots(lens, at, 'cube', 'face').filter((spot) => spot.inView);
    expect(under('face', face!.at)).toEqual({ kind: 'face', index: face!.index });
    expect(under('corner', face!.at)).toEqual({ kind: 'face', index: face!.index });
    expect(under('corner', { x: 4, y: 4 })).toBeNull();
  });

  it('settles where the finger let go: the nearest quarter turn, from above or below', () => {
    for (const { quarter, below } of RESTS) {
      const { yaw, pitch } = restTurn(quarter, below);
      expect(nearestRest({ yaw: yaw + 20 * DEG, pitch: pitch * 0.6 })).toEqual({ quarter, below });
    }
  });

  it('holds a solid up with its face exactly on the print', () => {
    const lens = lensAt({ x: 320, y: 190 }, 460);
    const spot = { x: 450, y: 150 };
    const size = 80;
    for (const id of SOLID_IDS)
      for (const print of printsOf(id)) {
        const { at, face } = heldAgainst(id, print, lens, spot, size);
        if (!SOLIDS[id].body) {
          // A disc straight on: its middle and its rim.
          const y = (SOLIDS[id].round!.h / 2) * face!.normal[1];
          const rim = project(lens, at, [print.w / 2, y, 0] as V3);
          expect(Math.hypot(rim.x - spot.x, rim.y - spot.y)).toBeCloseTo((print.w / 2) * size, 3);
          continue;
        }
        const index = SOLIDS[id].flatFaces.indexOf(face!);
        const outline = partSpots(lens, at, id, 'face')[index]!.shape;
        const xs = outline.map((p) => p.x);
        const ys = outline.map((p) => p.y);
        expect(Math.min(...xs)).toBeCloseTo(spot.x - (print.w / 2) * size, 3);
        expect(Math.max(...xs)).toBeCloseTo(spot.x + (print.w / 2) * size, 3);
        expect(Math.min(...ys)).toBeCloseTo(spot.y - (print.h / 2) * size, 3);
        expect(Math.max(...ys)).toBeCloseTo(spot.y + (print.h / 2) * size, 3);
      }
  });

  it('lays the shelf out inside the stage, each solid in its own cell', () => {
    for (const [width, height] of STAGES)
      for (const count of [3, 4, 5, 6]) {
        const ids = SOLID_IDS.slice(0, count);
        const { cells, left, right } = shelfLayout(width, height, ids);
        cells.forEach((cell, index) => {
          expect(cell.width).toBeGreaterThanOrEqual(44);
          expect(cell.height).toBeGreaterThanOrEqual(44);
          expect(cell.x).toBeGreaterThanOrEqual(0);
          expect(cell.x + cell.width).toBeLessThanOrEqual(width);
          expect(cell.y + cell.height).toBeLessThanOrEqual(height);
          if (index) expect(cell.x).toBeGreaterThanOrEqual(cells[index - 1]!.x + cell.width - 0.01);
          expect(cell.y).toBeGreaterThan(left.y + left.room / 2 - 1);
        });
        // The print and the solid held against it lie side by side.
        expect(right.x - left.x).toBeGreaterThan(0);
      }
  });

  it('moves everything down under the time track, and it still fits', () => {
    for (const [width, height] of STAGES) {
      const top = trackInset(height);
      const shelf = shelfLayout(width, height, SOLID_IDS.slice(0, 4), top);
      expect(shelf.left.y - shelf.left.room / 2).toBeGreaterThanOrEqual(top);
      expect(shelf.left.y + shelf.left.room / 2).toBeLessThanOrEqual(shelf.cells[0]!.y + 1);
      const sort = sortLayout(width, height, 'cube', top);
      const tall = sort.size * reachOf('cube');
      expect(sort.at.y - tall).toBeGreaterThanOrEqual(top);
      expect(sort.at.y + tall).toBeLessThanOrEqual(height - sort.crates + 4);
      const solo = soloLayout(width, height, 'cube', 1, top);
      expect(solo.at.y - solo.size * reachOf('cube')).toBeGreaterThanOrEqual(top);
      expect(solo.at.y + solo.size * reachOf('cube')).toBeLessThanOrEqual(height);
    }
  });
});
