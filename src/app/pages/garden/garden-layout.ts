import type { GardenFrame } from './garden-frame';
import { colOf, rowOf, SIDE } from './garden-math';

/**
 * Where the garden's camera stands and where each stone lands on screen. The 3D world sets its
 * camera from `poseFor`, the flat fallback draws its stones with `stoneQuad`, and the page lays
 * its tap targets over the stones with `stoneBox`, so all three agree to the pixel.
 *
 * The world's units: stones are one unit apart on the ground (y = 0). Stone 1 is at the back
 * left (x = -4.5, z = -4.5), stone 100 at the front right (x = 4.5, z = 4.5). The camera looks
 * down from the front (+z) at a fixed tilt and only moves its target and its distance.
 */

export const CAMERA = {
  /** Vertical field of view in degrees. */
  fov: 36,
  /** How steeply the camera looks down at a cut-out, in degrees above the ground. */
  tilt: 60,
  /** The whole garden is seen from higher up, so the back row stays easy to tap. */
  boardTilt: 76,
} as const;

/** Half of a stone's footprint: stones are a little smaller than their square. */
export const STONE_HALF = 0.44;
/** The top of a stone above the grass, where numbers and tap targets sit. */
export const STONE_TOP = 0.14;

export interface GardenPose {
  /** The point on the ground the camera looks at. */
  readonly x: number;
  readonly z: number;
  /** How far the camera is from that point. */
  readonly distance: number;
  /** How steeply the camera looks down, in degrees above the ground. */
  readonly tilt: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** The size the scene is laid out for before it has been measured (and in tests). */
export const DEFAULT_SIZE = { width: 800, height: 600 } as const;

/** Room kept free around the framed stones, as shares of the scene's width and height. */
const PAD = { side: 0.05, top: 0.08, bottom: 0.06 } as const;
/** The whole garden is tapped stone by stone, so it takes nearly all of the scene. */
const BOARD_PAD = { side: 0.015, top: 0.02, bottom: 0.02 } as const;

/** The height the time track takes at the top of the scene, in pixels; 0 without a timer. */
export function trackRoom(timed: boolean | undefined, width: number, height: number): number {
  if (!timed) return 0;
  return width < 440 || height < 330 ? 41 : 52;
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const HALF_FOV = Math.tan((CAMERA.fov * Math.PI) / 360);

/** Where a stone's centre lies on the ground. */
export function stonePlace(stone: number): { readonly x: number; readonly z: number } {
  return { x: colOf(stone) - (SIDE - 1) / 2, z: rowOf(stone) - (SIDE - 1) / 2 };
}

/** The camera's position for a pose, in world units. */
export function cameraPlace(pose: GardenPose): {
  readonly x: number;
  readonly y: number;
  readonly z: number;
} {
  const tilt = radians(pose.tilt);
  return {
    x: pose.x,
    y: pose.distance * Math.sin(tilt),
    z: pose.z + pose.distance * Math.cos(tilt),
  };
}

/**
 * A world point on screen, in pixels from the scene's top left. The same pinhole camera as
 * Three.js: position from `cameraPlace`, looking at the pose's ground point, `CAMERA.fov`.
 */
export function project(
  pose: GardenPose,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
): Point {
  const sin = Math.sin(radians(pose.tilt));
  const cos = Math.cos(radians(pose.tilt));
  const dx = x - pose.x;
  const dy = y - pose.distance * sin;
  const dz = z - pose.z - pose.distance * cos;
  // The camera's axes: it looks down its forward, with no roll.
  const depth = -dy * sin - dz * cos;
  const upward = dy * cos - dz * sin;
  const scale = height / (2 * HALF_FOV * depth);
  return { x: width / 2 + dx * scale, y: height / 2 - upward * scale };
}

/** The largest a stone may show, so a small cut-out does not fill a tablet with three stones. */
function largestStone(width: number, height: number): number {
  return Math.max(56, Math.min(132, Math.min(width, height) * 0.2));
}

function bounds(stones: readonly number[], margin: number) {
  const places = stones.map(stonePlace);
  return {
    left: Math.min(...places.map((p) => p.x)) - 0.5 - margin,
    right: Math.max(...places.map((p) => p.x)) + 0.5 + margin,
    back: Math.min(...places.map((p) => p.z)) - 0.5 - margin,
    front: Math.max(...places.map((p) => p.z)) + 0.5 + margin,
  };
}

/**
 * The camera that frames a set of stones: all of them in view with a little garden around them,
 * as large as fits, centred in the room the scene leaves free. A cut-out gets a ring of blank
 * stones around it; the whole garden fills the scene.
 */
export function poseFor(
  stones: readonly number[],
  width: number = DEFAULT_SIZE.width,
  height: number = DEFAULT_SIZE.height,
  timed = false,
): GardenPose {
  const w = width || DEFAULT_SIZE.width;
  const h = height || DEFAULT_SIZE.height;
  const whole = stones.length >= SIDE * SIDE;
  const box = bounds(stones, whole ? 0.12 : 0.8);
  const pad = whole ? BOARD_PAD : PAD;
  const free = {
    left: w * pad.side,
    right: w * (1 - pad.side),
    top: Math.max(h * pad.top, trackRoom(timed, w, h)),
    bottom: h * (1 - pad.bottom),
  };
  const nearest = h / (2 * HALF_FOV * largestStone(w, h));
  const fits = (pose: GardenPose) => {
    const corners = [
      project(pose, box.left, 0, box.back, w, h),
      project(pose, box.right, 0, box.back, w, h),
      project(pose, box.left, 0, box.front, w, h),
      project(pose, box.right, 0, box.front, w, h),
    ];
    return {
      inside: corners.every(
        (c) => c.x >= free.left && c.x <= free.right && c.y >= free.top && c.y <= free.bottom,
      ),
      top: Math.min(...corners.map((c) => c.y)),
      bottom: Math.max(...corners.map((c) => c.y)),
    };
  };
  let pose: GardenPose = {
    x: (box.left + box.right) / 2,
    z: (box.back + box.front) / 2,
    distance: 0,
    tilt: whole ? CAMERA.boardTilt : CAMERA.tilt,
  };
  // Fit the distance, slide the target until the stones sit in the middle of the free room,
  // and fit again: twice is enough to settle.
  for (let pass = 0; pass < 3; pass++) {
    let near = nearest;
    let far = 90;
    if (fits({ ...pose, distance: near }).inside) far = near;
    for (let step = 0; step < 24 && far - near > 0.01; step++) {
      const middle = (near + far) / 2;
      if (fits({ ...pose, distance: middle }).inside) far = middle;
      else near = middle;
    }
    pose = { ...pose, distance: far };
    const shown = fits(pose);
    const off = (shown.top + shown.bottom) / 2 - (free.top + free.bottom) / 2;
    const perUnit = (shown.bottom - shown.top) / (box.front - box.back);
    pose = { ...pose, z: pose.z + off / perUnit };
  }
  return pose;
}

/** The four corners of a stone's top on screen: back left, back right, front right, front left. */
export function stoneQuad(
  pose: GardenPose,
  stone: number,
  width: number,
  height: number,
  half: number = STONE_HALF,
  lift: number = STONE_TOP,
): readonly [Point, Point, Point, Point] {
  const { x, z } = stonePlace(stone);
  return [
    project(pose, x - half, lift, z - half, width, height),
    project(pose, x + half, lift, z - half, width, height),
    project(pose, x + half, lift, z + half, width, height),
    project(pose, x - half, lift, z + half, width, height),
  ];
}

/** The upright box around a stone's top on screen: where its tap target goes. */
export function stoneBox(pose: GardenPose, stone: number, width: number, height: number): Box {
  const quad = stoneQuad(pose, stone, width, height, 0.5);
  const xs = quad.map((point) => point.x);
  const ys = quad.map((point) => point.y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
}

/** Every stone of the garden, for framing the whole board. */
export const ALL_STONES: readonly number[] = Array.from({ length: SIDE * SIDE }, (_, i) => i + 1);

/** Half the width of the lawn in view, at the middle of the picture. */
export function halfWidth(pose: GardenPose, aspect: number): number {
  return pose.distance * Math.tan(radians(CAMERA.fov / 2)) * aspect;
}

/**
 * Where the crickets of the night sit: in front of a cut-out, or on the rim of the whole garden.
 * Never on a number, and never past the edge of the picture.
 */
export function cricketSpots(
  frame: Pick<GardenFrame, 'cells' | 'route' | 'task'>,
  pose: GardenPose,
  aspect: number,
): readonly { readonly x: number; readonly z: number }[] {
  const stones = frame.cells.length ? frame.cells : (frame.route ?? []);
  if (frame.task === 'find' || !stones.length)
    return [
      { x: 5.25, z: 1.4 },
      { x: -5.25, z: 3.4 },
      { x: 5.25, z: -2.4 },
    ];
  const places = stones.map(stonePlace);
  const left = Math.min(...places.map((place) => place.x));
  const right = Math.max(...places.map((place) => place.x));
  const front = Math.max(...places.map((place) => place.z)) + 0.95;
  const edge = halfWidth(pose, aspect) * 0.74;
  return [
    { x: Math.min(pose.x + edge, right + 1.3), z: front },
    { x: Math.max(pose.x - edge, left - 1.1), z: front + 0.2 },
    { x: Math.min(pose.x + edge * 0.86, right + 0.7), z: front + 1 },
  ];
}
