import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vite-plus/test';
import {
  type Box,
  CAMERA,
  cameraPlace,
  CAR,
  carAt,
  carBox,
  carX,
  engineX,
  fieldBox,
  frontSpot,
  PLATFORM,
  project,
  roofBox,
  type Scenario,
  trackInset,
  unproject,
  type View,
  viewFor,
  waitBox,
} from './express-layout';
import { MIDDLE } from './express-squares';

/** The board on the devices the game is made for, and one before it is measured. */
const SIZES = [
  ['phone', 358, 236],
  ['small phone', 343, 176],
  ['phone sideways', 344, 262],
  ['tablet upright', 788, 552],
  ['tablet sideways', 676, 665],
  ['unmeasured', 0, 0],
] as const;
const TRAINS: readonly Scenario[] = (['left', 'right'] as const).flatMap((side) => [
  ...[3, 4, 5].map((size) => ({ mode: 'seat', size, side }) as const),
  { mode: 'seat', size: 3, side, bags: true },
]);
const px = (view: View, box: Box) => ({
  left: (box.left / 100) * view.width,
  right: ((box.left + box.width) / 100) * view.width,
  top: (box.top / 100) * view.height,
  bottom: ((box.top + box.height) / 100) * view.height,
});

describe.each(SIZES)('the station on a %s', (_, width, height) => {
  // Without a timer, and with the time track over the top of the picture.
  const insets = [0, trackInset(height)];
  const views = insets.flatMap((inset) =>
    TRAINS.map((scenario) => viewFor(width, height, { ...scenario, inset })),
  );
  const freight = insets.flatMap((inset) =>
    (['left', 'right'] as const).map((side) =>
      viewFor(width, height, { mode: 'square', size: 1, side, inset }),
    ),
  );
  const inside = (view: View, box: Box) => {
    const { left, right, top, bottom } = px(view, box);
    expect(left).toBeGreaterThanOrEqual(-0.5);
    expect(top).toBeGreaterThanOrEqual(-0.5);
    expect(right).toBeLessThanOrEqual(view.width + 0.5);
    expect(bottom).toBeLessThanOrEqual(view.height + 0.5);
    // Never smaller than a fingertip.
    expect(right - left).toBeGreaterThanOrEqual(43.9);
    expect(bottom - top).toBeGreaterThanOrEqual(43.9);
  };

  it('projects like the 3D camera, and back again', () => {
    for (const view of [...views, ...freight]) {
      const camera = new PerspectiveCamera(CAMERA.fov, view.width / view.height, 0.1, 200);
      const place = cameraPlace(view);
      camera.position.set(place.x, place.y, place.z);
      camera.lookAt(0, 0, 0);
      camera.setViewOffset(view.width, view.height, 0, view.shift, view.width, view.height);
      camera.updateMatrixWorld();
      for (const [x, y, z] of [
        [0, 0, 0],
        [2, 1.5, 0.5],
        [-3, PLATFORM.y, PLATFORM.z],
        [1, 3, -6],
      ] as const) {
        const point = new Vector3(x, y, z).project(camera);
        const flat = project(view, x, y, z);
        expect(flat.x).toBeCloseTo(((point.x + 1) / 2) * view.width, 3);
        expect(flat.y).toBeCloseTo(((1 - point.y) / 2) * view.height, 3);
        const back = unproject(view, flat.x, flat.y, z);
        expect(back.x).toBeCloseTo(x, 6);
        expect(back.y).toBeCloseTo(y, 6);
      }
    }
  });

  it('has every carriage and everybody who waits in the picture, big enough to touch', () => {
    for (const view of views) {
      const spots = view.bags ? 2 * view.size : view.size;
      for (let car = 0; car < view.size; car++) {
        inside(view, carBox(view, car));
        if (view.bags) inside(view, roofBox(view, car));
      }
      for (let index = 0; index < spots; index++) inside(view, waitBox(view, index, spots));
    }
  });

  it('keeps the crates and signs of a freight wagon in the picture', () => {
    for (const view of freight)
      for (let field = 0; field < 8; field++) inside(view, fieldBox(view, field));
  });

  it('hangs the sign in the middle over the crates without hiding their numbers', () => {
    for (const view of freight) {
      const sign = px(view, fieldBox(view, MIDDLE));
      const digit = 0.2 * (sign.bottom - sign.top);
      for (let crate = 0; crate < 4; crate++) {
        const { left, right, top, bottom } = px(view, fieldBox(view, crate));
        const x = (left + right) / 2;
        const y = (top + bottom) / 2;
        const beside = Math.max(sign.left - x, x - sign.right);
        const above = Math.max(sign.top - y, y - sign.bottom);
        expect(Math.max(beside, above)).toBeGreaterThan(digit);
      }
    }
  });

  it('leaves the top free for the time track', () => {
    // A fingertip's frame may reach a little under the strip; what it shows does not.
    const top = trackInset(height) - 8;
    for (const view of views.slice(TRAINS.length))
      for (let car = 0; car < view.size; car++)
        expect(px(view, (view.bags ? roofBox : carBox)(view, car)).top).toBeGreaterThanOrEqual(top);
    for (const view of freight.slice(2))
      for (let field = 0; field < 8; field++)
        expect(px(view, fieldBox(view, field)).top).toBeGreaterThanOrEqual(top);
  });

  it('puts neighbours side by side, not on top of each other', () => {
    for (const view of views) {
      const spots = view.bags ? 2 * view.size : view.size;
      const rows = [
        Array.from({ length: view.size }, (_unused, car) => carBox(view, car)),
        Array.from({ length: spots }, (_unused, index) => waitBox(view, index, spots)),
      ];
      for (const row of rows) {
        const sorted = [...row].map((box) => px(view, box)).sort((a, b) => a.left - b.left);
        sorted.slice(1).forEach((box, index) => {
          // Five carriages on the smallest phone share a pixel or two of their fingertips, and a
          // few more under the time track; what is left of each is still far over 24 pixels.
          expect(box.left).toBeGreaterThanOrEqual(
            sorted[index]!.right - (view.width < 350 ? 12 : 2),
          );
        });
      }
    }
  });

  it('finds the carriage somebody is dropped on, and none beside the train', () => {
    for (const view of views) {
      for (let car = 0; car < view.size; car++) {
        const { left, top, width: w, height: h } = carBox(view, car);
        expect(carAt(view, left + w / 2, top + h / 2)).toBe(car);
      }
      const { x, y } = project(view, 0, PLATFORM.y, PLATFORM.front);
      expect(carAt(view, (x / view.width) * 100, (y / view.height) * 100)).toBeNull();
      const engine = project(view, engineX(view), CAR.wall, 0);
      expect(carAt(view, (engine.x / view.width) * 100, (engine.y / view.height) * 100)).toBeNull();
    }
  });
});

describe('the front of the train', () => {
  it('is where the engine is, on either side, with carriage 1 right behind it', () => {
    for (const side of ['left', 'right'] as const) {
      const view = viewFor(800, 460, { mode: 'seat', size: 4, side });
      const towards = side === 'left' ? 1 : -1;
      const row = [engineX(view), ...[0, 1, 2, 3].map((car) => carX(view, car))];
      row.slice(1).forEach((x, index) => expect((x - row[index]!) * towards).toBeGreaterThan(0));
      expect(Math.sign(frontSpot(view).x - 50)).toBe(-towards);
    }
  });
});
