import { timeTrackRoom } from '@feenland/ui';
import { describe, expect, it } from 'vite-plus/test';
import {
  ALL_STONES,
  CAMERA,
  cameraPlace,
  cricketSpots,
  DEFAULT_SIZE,
  poseFor,
  project,
  stoneBox,
  stonePlace,
  type GardenPose,
} from './garden-layout';
import { stoneTarget } from './garden-stones';
import { createRound, gardenStages, stepFrom } from './garden-math';
import { seeded } from '../../core/random';

const SIZES = [
  { name: 'phone', width: 366, height: 380 },
  { name: 'phone on its side', width: 440, height: 290 },
  { name: 'tablet upright', width: 796, height: 740 },
  { name: 'tablet on its side', width: 690, height: 700 },
  { name: 'desktop', width: 740, height: 760 },
];

describe('the garden camera', () => {
  it('puts stone 1 at the back left and stone 100 at the front right', () => {
    expect(stonePlace(1)).toEqual({ x: -4.5, z: -4.5 });
    expect(stonePlace(10)).toEqual({ x: 4.5, z: -4.5 });
    expect(stonePlace(100)).toEqual({ x: 4.5, z: 4.5 });
    expect(stonePlace(56)).toEqual({ x: 0.5, z: 0.5 });
  });

  it('stands above and in front of the point it looks at', () => {
    const place = cameraPlace({ x: 1, z: 2, distance: 10, tilt: 90 });
    expect(place.x).toBe(1);
    expect(place.y).toBeCloseTo(10);
    expect(place.z).toBeCloseTo(2);
    const tilted = cameraPlace({ x: 0, z: 0, distance: 10, tilt: 30 });
    expect(tilted.y).toBeCloseTo(5);
    expect(tilted.z).toBeCloseTo(8.66, 2);
  });

  it('projects like a pinhole camera', () => {
    const straightDown: GardenPose = { x: 0, z: 0, distance: 10, tilt: 90 };
    const perUnit = 600 / (2 * Math.tan((CAMERA.fov * Math.PI) / 360) * 10);
    // The point it looks at lands in the middle of the scene.
    expect(project(straightDown, 0, 0, 0, 800, 600)).toEqual({ x: 400, y: 300 });
    // Right is right, the front (larger z) is lower on screen.
    const right = project(straightDown, 1, 0, 0, 800, 600);
    expect(right.x).toBeCloseTo(400 + perUnit);
    expect(right.y).toBeCloseTo(300);
    const front = project(straightDown, 0, 0, 1, 800, 600);
    expect(front.x).toBeCloseTo(400);
    expect(front.y).toBeCloseTo(300 + perUnit);
    // A point lifted towards the camera looks bigger: halfway up, twice the size.
    expect(project(straightDown, 1, 5, 0, 800, 600).x).toBeCloseTo(400 + 2 * perUnit);
    // Tilted, the looked-at point still lands in the middle, and nearer stones show larger.
    const tilted: GardenPose = { x: 2, z: -1, distance: 12, tilt: 60 };
    const centre = project(tilted, 2, 0, -1, 800, 600);
    expect(centre.x).toBeCloseTo(400);
    expect(centre.y).toBeCloseTo(300);
    const back = project(tilted, 3, 0, -3, 800, 600).x - project(tilted, 2, 0, -3, 800, 600).x;
    const near = project(tilted, 3, 0, 1, 800, 600).x - project(tilted, 2, 0, 1, 800, 600).x;
    expect(near).toBeGreaterThan(back);
  });

  it('falls back to the default size before the scene is measured', () => {
    expect(poseFor([45, 46, 47], 0, 0)).toEqual(
      poseFor([45, 46, 47], DEFAULT_SIZE.width, DEFAULT_SIZE.height),
    );
  });

  it('looks at a cut-out from the cut-out tilt and at the whole garden from higher up', () => {
    expect(poseFor([45, 46, 47]).tilt).toBe(CAMERA.tilt);
    expect(poseFor(ALL_STONES).tilt).toBe(CAMERA.boardTilt);
  });
});

describe('framing a cut-out', () => {
  const cuts = gardenStages.flatMap((stage) =>
    [1, 2, 3, 4, 5, 6].flatMap((seed) => createRound(stage, seeded(seed))),
  );

  for (const size of SIZES)
    it(`keeps every stone of every cut-out inside the scene on a ${size.name}`, () => {
      for (const cut of cuts) {
        const pose = poseFor(cut.cells, size.width, size.height);
        for (const stone of cut.cells) {
          const box = stoneBox(pose, stone, size.width, size.height);
          expect(box.left).toBeGreaterThanOrEqual(0);
          expect(box.top).toBeGreaterThanOrEqual(0);
          expect(box.left + box.width).toBeLessThanOrEqual(size.width);
          expect(box.top + box.height).toBeLessThanOrEqual(size.height);
          // Big enough to read a two-digit number and to tap with a small finger.
          expect(box.width).toBeGreaterThanOrEqual(44);
          expect(box.height).toBeGreaterThanOrEqual(36);
        }
      }
    });

  it('keeps the tap targets of neighbours apart, inside their stones', () => {
    for (const size of SIZES)
      for (const cut of cuts.slice(0, 80)) {
        const pose = poseFor(cut.cells, size.width, size.height);
        for (const stone of cut.cells) {
          const target = stoneTarget(pose, stone, size.width, size.height);
          const around = stoneBox(pose, stone, size.width, size.height);
          expect(target.left).toBeGreaterThanOrEqual(around.left);
          expect(target.top).toBeGreaterThanOrEqual(around.top);
          expect(target.left + target.width).toBeLessThanOrEqual(around.left + around.width);
          expect(target.top + target.height).toBeLessThanOrEqual(around.top + around.height);
          // Still most of the stone, and never smaller than a comfortable tap.
          expect(target.width).toBeGreaterThanOrEqual(around.width * 0.7);
          expect(target.width).toBeGreaterThanOrEqual(40);
          expect(target.height).toBeGreaterThanOrEqual(36);
          const right = stepFrom(stone, 'right');
          if (right && cut.cells.includes(right)) {
            const next = stoneTarget(pose, right, size.width, size.height);
            expect(target.left + target.width).toBeLessThanOrEqual(next.left + 0.01);
          }
          const down = stepFrom(stone, 'down');
          if (down && cut.cells.includes(down)) {
            const next = stoneTarget(pose, down, size.width, size.height);
            expect(target.top + target.height).toBeLessThanOrEqual(next.top + 0.01);
          }
        }
      }
  });

  it('does not blow three stones up to fill a tablet', () => {
    const pose = poseFor([45, 46, 47], 796, 740);
    expect(stoneBox(pose, 46, 796, 740).width).toBeLessThanOrEqual(160);
  });
});

describe('framing the whole garden', () => {
  for (const size of SIZES)
    it(`keeps all hundred stones in view and tappable on a ${size.name}`, () => {
      const pose = poseFor(ALL_STONES, size.width, size.height);
      for (const stone of ALL_STONES) {
        const box = stoneBox(pose, stone, size.width, size.height);
        expect(box.left).toBeGreaterThanOrEqual(0);
        expect(box.top).toBeGreaterThanOrEqual(0);
        expect(box.left + box.width).toBeLessThanOrEqual(size.width);
        expect(box.top + box.height).toBeLessThanOrEqual(size.height);
      }
      // The back row is the smallest. On tablets it is a comfortable target; on an upright
      // phone it comes close to the 24 px WCAG 2.2 asks of a target (nothing taps the whole
      // garden yet: the finish card only shows it).
      const back = stoneBox(pose, 5, size.width, size.height);
      const least = size.width >= 600 ? 36 : size.height >= 380 ? 22 : 16;
      expect(back.width).toBeGreaterThanOrEqual(least);
      expect(back.height).toBeGreaterThanOrEqual(least);
    });
});

it('keeps the whole garden below the time track', () => {
  for (const { name, width, height } of SIZES) {
    const pose = poseFor(ALL_STONES, width, height, true);
    for (let stone = 1; stone <= 10; stone++)
      expect(stoneBox(pose, stone, width, height).top, name).toBeGreaterThanOrEqual(
        timeTrackRoom(true, width, height) - 1,
      );
  }
});

it('seats the crickets beside a cut-out, off its stones and inside the picture', () => {
  for (const { name, width, height } of SIZES) {
    const cells = [42, 43, 52, 53];
    const pose = poseFor(cells, width, height, true);
    for (const spot of cricketSpots({ cells, route: null, task: 'fill' }, pose, width / height)) {
      const at = project(pose, spot.x, 0, spot.z, width, height);
      expect(at.x, name).toBeGreaterThan(0);
      expect(at.x, name).toBeLessThan(width);
      for (const stone of cells) {
        const box = stoneBox(pose, stone, width, height);
        const inside =
          at.x > box.left &&
          at.x < box.left + box.width &&
          at.y > box.top &&
          at.y < box.top + box.height;
        expect(inside, `${name} ${stone}`).toBe(false);
      }
    }
  }
});
