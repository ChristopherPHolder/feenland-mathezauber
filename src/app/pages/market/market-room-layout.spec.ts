import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vite-plus/test';
import { projectRoom, ROOM_ASPECT, ROOM_CAMERA, ROOM_SPOTS } from './market-room-layout';

describe('The hero’s room layout', () => {
  it('projects spots exactly where the 3D camera draws them', () => {
    const camera = new PerspectiveCamera(ROOM_CAMERA.fov, ROOM_ASPECT, 0.1, 200);
    camera.position.set(...ROOM_CAMERA.position);
    camera.lookAt(...ROOM_CAMERA.target);
    camera.updateMatrixWorld();
    for (const spot of ROOM_SPOTS) {
      const ndc = new Vector3(...spot.at).project(camera);
      const share = projectRoom(spot.at);
      expect(share.x).toBeCloseTo((ndc.x + 1) / 2, 6);
      expect(share.y).toBeCloseTo((1 - ndc.y) / 2, 6);
    }
  });

  it('keeps every spot on the stage and far enough apart for a finger', () => {
    const points = ROOM_SPOTS.map((spot) => projectRoom(spot.at));
    for (const point of points) {
      expect(point.x).toBeGreaterThan(0.06);
      expect(point.x).toBeLessThan(0.94);
      expect(point.y).toBeGreaterThan(0.1);
      expect(point.y).toBeLessThan(0.95);
    }
    // In stage heights: a 390px phone shows the stage about 300px tall, so 0.14 is 42px.
    for (const [index, a] of points.entries())
      for (const b of points.slice(index + 1))
        expect(Math.hypot((a.x - b.x) * ROOM_ASPECT, a.y - b.y)).toBeGreaterThan(0.14);
    expect(new Set(ROOM_SPOTS.map((spot) => spot.id)).size).toBe(ROOM_SPOTS.length);
  });
});
