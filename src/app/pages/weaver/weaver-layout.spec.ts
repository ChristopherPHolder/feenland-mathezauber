import { describe, expect, it } from 'vite-plus/test';
import { PerspectiveCamera, Vector3 } from 'three';
import {
  CAMERA,
  cameraPlace,
  clothSpot,
  loomFor,
  placeRibbon,
  placeStairs,
  project,
} from './weaver-layout';

/** The loom's box on the four devices the game is made for, and one before it is measured. */
const SIZES = [
  ['phone', 366, 438],
  ['phone sideways', 511, 260],
  ['tablet upright', 796, 774],
  ['tablet sideways', 1156, 498],
  ['unmeasured', 0, 0],
] as const;

describe.each(SIZES)('the loom on a %s', (_, width, height) => {
  const loom = loomFor(width, height);

  it('projects like the 3D camera', () => {
    const camera = new PerspectiveCamera(CAMERA.fov, loom.width / loom.height, 0.1, 200);
    const place = cameraPlace(loom);
    camera.position.set(place.x, place.y, place.z);
    camera.lookAt(0, loom.camera.y, 0);
    camera.updateMatrixWorld();
    for (const [x, y, z] of [
      [0, loom.camera.y, 0],
      [2, 3, 0],
      [-3, 1, 0.5],
    ]) {
      const point = new Vector3(x, y, z).project(camera);
      const flat = project(loom, x, y, z);
      expect(flat.x).toBeCloseTo(((point.x + 1) / 2) * loom.width, 3);
      expect(flat.y).toBeCloseTo(((1 - point.y) / 2) * loom.height, 3);
    }
  });

  it('keeps every bead, tile and row inside the picture', () => {
    const inside = (x: number, y: number) => {
      const at = project(loom, x, y);
      return at.x >= 0 && at.x <= loom.width && at.y >= 0 && at.y <= loom.height;
    };
    for (let count = 1; count <= 20; count++) {
      const { spots } = placeRibbon(loom, count, { places: true });
      expect(spots).toHaveLength(count);
      for (const { x, y, size } of spots) {
        expect(inside(x - size / 2, y - size / 2) && inside(x + size / 2, y + size / 2)).toBe(true);
        expect(y + size / 2).toBeLessThanOrEqual(loom.work.top + 0.01);
      }
    }
    const { feet, rise } = placeStairs(loom, 10, 21);
    for (const { x, y } of feet) expect(inside(x, y + rise * 20)).toBe(true);
    for (let row = 0; row < loom.cloth.rows; row++)
      expect(clothSpot(loom, row, 0).y).toBeGreaterThan(loom.cloth.bottom);
  });

  it('lays two ribbons bead under bead, inside the band the ribbon is woven in', () => {
    for (const [count, gapAfter, places] of [
      [6, null, false],
      [7, null, false],
      [13, 13, true],
      [15, null, true],
    ] as const) {
      const pair = placeRibbon(loom, 2 * count, { pair: true, gapAfter, places });
      expect(pair.bands).toHaveLength(2);
      expect(pair.gap === null).toBe(gapAfter === null);
      pair.spots.slice(0, count).forEach((spot, n) => {
        const under = pair.spots[count + n];
        expect(under.x).toBeCloseTo(spot.x);
        expect(spot.y - under.y).toBeGreaterThan(spot.size);
        expect(Math.abs(spot.x) + spot.size / 2).toBeLessThanOrEqual(loom.inner / 2 + 0.01);
        expect(spot.y + spot.size / 2).toBeLessThanOrEqual(loom.work.top + 0.01);
        expect(under.y - pair.label).toBeGreaterThanOrEqual(loom.work.bottom - 0.01);
      });
    }
  });

  it('leaves Tilda room to stand and hop over the loom', () => {
    expect(project(loom, 0, loom.beam + 1.9).y).toBeGreaterThanOrEqual(0);
  });

  it('gives every bead of a long ribbon a 44 px target', () => {
    for (let count = 7; count <= 12; count++) {
      const { pitch } = placeRibbon(loom, count, { kind: 'mend' });
      expect(pitch * loom.scale).toBeGreaterThanOrEqual(44);
    }
  });
});

describe('the ribbon', () => {
  it('leaves room for the mirror and for the part that rolls on unseen', () => {
    const loom = loomFor(1148, 560);
    const border = placeRibbon(loom, 6, { mirror: true }).spots;
    expect(border[3].x - border[2].x).toBeGreaterThan(border[2].x - border[1].x);
    expect(border[0].x).toBeCloseTo(-border[5].x);
    const far = placeRibbon(loom, 7, { gapAfter: 6 });
    expect(far.spots).toHaveLength(7);
    expect(far.gap!.x).toBeGreaterThan(far.spots[5].x);
    expect(far.gap!.x).toBeLessThan(far.spots[6].x);
  });
});
