import { describe, expect, it } from 'vite-plus/test';
import { MapView, MAX_ZOOM, MIN_ZOOM } from './map-view';

function view() {
  const map = new MapView();
  map.setSize(800, 600);
  map.setMap({ minX: -40, maxX: 40, minZ: -40, maxZ: 40 }, 20);
  map.setClear(-120, 30, true);
  return map;
}

describe('MapView', () => {
  it('shows what it looks at in the middle of the clear part of the screen, at its scale', () => {
    const map = view();
    map.jump({ x: 5, z: -7, zoom: 1 });
    const at = map.project(5, 0, -7)!;
    expect(at.x).toBeCloseTo(400 - 120);
    expect(at.y).toBeCloseTo(300 + 30);
    expect(at.scale).toBeCloseTo(20);
  });

  it('finds the ground under any point of the screen it projected', () => {
    const map = view();
    for (const [x, z] of [
      [0, 0],
      [9, -11],
      [-8, 6],
    ] as const) {
      const at = map.project(x, 0, z)!;
      const ground = map.ground(at.x, at.y)!;
      expect(ground.x).toBeCloseTo(x, 5);
      expect(ground.z).toBeCloseTo(z, 5);
    }
  });

  it('keeps the ground under the finger while dragging and zooming', () => {
    const map = view();
    const anchor = map.ground(500, 200)!;
    for (let step = 0; step < 6; step++) map.drag(anchor, 380, 330);
    const dragged = map.project(anchor.x, 0, anchor.z)!;
    expect(dragged.x).toBeCloseTo(380, 1);
    expect(dragged.y).toBeCloseTo(330, 1);
    map.zoomTo(1.5, 380, 330);
    const zoomed = map.project(anchor.x, 0, anchor.z)!;
    expect(Math.hypot(zoomed.x - 380, zoomed.y - 330)).toBeLessThan(12);
  });

  it('never leaves the map or its zoom range', () => {
    const map = view();
    map.jump({ x: 900, z: -900, zoom: 9 });
    expect(map.at).toEqual({ x: 40, z: -40, zoom: MAX_ZOOM });
    map.jump({ zoom: 0.01 });
    expect(map.at.zoom).toBe(MIN_ZOOM);
    // From high up the whole map is in view, so it stays near the middle.
    expect(Math.abs(map.at.x)).toBeLessThan(10);
  });

  it('flies there in time, and at once with calm motion', () => {
    const map = view();
    map.fly({ x: 10 }, 0.5);
    map.tick(0.25);
    expect(map.at.x).toBeGreaterThan(0);
    expect(map.at.x).toBeLessThan(10);
    map.tick(0.3);
    expect(map.at.x).toBe(10);
    expect(map.flying).toBe(false);
    map.fly({ x: -10 }, 0.5);
    map.tick(0.01, true);
    expect(map.at.x).toBe(-10);
  });

  it('runs on after a flick and comes to rest', () => {
    const map = view();
    map.release(10, 0);
    for (let step = 0; step < 200; step++) map.tick(0.016);
    const rest = map.at.x;
    expect(rest).toBeGreaterThan(1);
    expect(rest).toBeLessThan(4);
    map.tick(0.016);
    expect(map.at.x).toBe(rest);
  });
});
