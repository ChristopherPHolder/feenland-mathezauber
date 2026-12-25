import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vite-plus/test';
import { LANDS, PATCHES } from '../../core/valley/lands';
import {
  DRAGON_HOMES,
  goldenHome,
  HOMES,
  NICE_ORDER,
  PATCH_SPOTS,
  project,
  VALLEY_ASPECT,
  VALLEY_CAMERA,
} from './valley-layout';

describe('the valley’s layout', () => {
  it('lands exactly where the 3D camera draws', () => {
    const camera = new PerspectiveCamera(VALLEY_CAMERA.fov, VALLEY_ASPECT, 0.1, 200);
    camera.position.set(...VALLEY_CAMERA.position);
    camera.lookAt(...VALLEY_CAMERA.target);
    camera.updateMatrixWorld();
    for (const spot of [...PATCH_SPOTS, ...HOMES]) {
      const seen = new Vector3(...spot).project(camera);
      expect(project(spot).x).toBeCloseTo((seen.x + 1) / 2, 6);
      expect(project(spot).y).toBeCloseTo((1 - seen.y) / 2, 6);
    }
  });

  it('keeps every patch in the picture and far enough apart for a finger', () => {
    expect(PATCH_SPOTS).toHaveLength(PATCHES);
    expect([...NICE_ORDER].sort((a, b) => a - b)).toEqual(PATCH_SPOTS.map((_, index) => index));
    const seen = PATCH_SPOTS.map(project);
    for (const { x, y } of seen) {
      expect(x).toBeGreaterThan(0.07);
      expect(x).toBeLessThan(0.93);
      expect(y).toBeGreaterThan(0.12);
      expect(y).toBeLessThan(0.92);
    }
    // In box heights: a phone shows the box about 300 pixels tall.
    for (const [index, a] of seen.entries())
      for (const b of seen.slice(index + 1))
        expect(Math.hypot((a.x - b.x) * VALLEY_ASPECT, a.y - b.y)).toBeGreaterThan(0.16);
  });

  it('has a home for every creature, in the picture', () => {
    for (const land of LANDS) expect(land.creatures.length).toBeLessThanOrEqual(HOMES.length);
    for (const spot of [...HOMES, ...HOMES.map(goldenHome), ...DRAGON_HOMES]) {
      const { x, y } = project(spot);
      expect(x, String(spot)).toBeGreaterThan(0.03);
      expect(x, String(spot)).toBeLessThan(0.97);
      expect(y, String(spot)).toBeGreaterThan(0.08);
      expect(y, String(spot)).toBeLessThan(0.95);
    }
  });
});
