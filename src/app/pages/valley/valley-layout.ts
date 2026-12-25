import { PATCHES } from '../../core/valley/lands';

/**
 * Where everything stands in the valley and where that lands on screen. The 3D world builds on
 * these points, the page lays a button over each patch, and both look through the same camera.
 * Plain maths only, no Three.js.
 */

/** x right, y up, z towards the camera. */
export type Spot = readonly [number, number, number];

/** The box the camera frames: its width over its height. */
export const VALLEY_ASPECT = 1.25;

export const VALLEY_CAMERA = {
  position: [0, 7.4, 10.4] as const,
  target: [0, 0.55, -0.55] as const,
  /** Vertical field of view in degrees. */
  fov: 34,
};

/** The patches, row by row from the back, so tall things never hide the ones before them. */
export const PATCH_SPOTS: readonly Spot[] = [
  ...[-3.75, -1.25, 1.25, 3.75].map((x): Spot => [x, 0, -2.9]),
  ...[-2.6, 0, 2.6].map((x): Spot => [x, 0, -0.45]),
  ...[-2.35, 0, 2.35].map((x): Spot => [x, 0, 2.05]),
];

/** Where each creature of a land lives, in the order of the land's list: between the rows. */
export const HOMES: readonly Spot[] = [
  [-3.7, 0, 0.75],
  [-1.3, 0, 0.8],
  [1.3, 0, 0.8],
  [3.7, 0, 0.75],
  [-1.25, 0, -1.6],
  [1.25, 0, -1.6],
  [-3.9, 0, -1.55],
  [3.9, 0, -1.55],
];

/** A golden twin lives beside the creature it belongs to. */
export const goldenHome = ([x, y, z]: Spot): Spot => [x + (x < 0 ? -0.62 : 0.62), y, z - 0.12];

/** The child's own dragons come to visit at the front. */
export const DRAGON_HOMES: readonly Spot[] = [
  [-3.55, 0, 2.45],
  [3.55, 0, 2.45],
  [0, 0, -4.1],
];

/** The snow globe stands at the front, and a dragon back from a trip lands beside it. */
export const GLOBE_SPOT: Spot = [-1.25, 0, 3.45];
export const LANDING: Spot = [1.25, 0, 3.45];

/** The flying ship hovers behind the land on the right. */
export const SHIP_SPOT: Spot = [2.75, 1.5, -5.8];

const sub = (a: Spot, b: Spot): Spot => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Spot, b: Spot) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Spot, b: Spot): Spot => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Spot): Spot => {
  const long = Math.hypot(...a);
  return [a[0] / long, a[1] / long, a[2] / long];
};
const FORWARD = unit(sub(VALLEY_CAMERA.target, VALLEY_CAMERA.position));
const RIGHT = unit(cross(FORWARD, [0, 1, 0]));
const UP = cross(RIGHT, FORWARD);
const HALF = Math.tan((VALLEY_CAMERA.fov * Math.PI) / 360);

/** Where a point lands in the box, as shares of its width and height from the top left. */
export function project(point: Spot): { x: number; y: number } {
  const offset = sub(point, VALLEY_CAMERA.position);
  const depth = dot(offset, FORWARD) * HALF;
  return {
    x: (dot(offset, RIGHT) / (depth * VALLEY_ASPECT) + 1) / 2,
    y: (1 - dot(offset, UP) / depth) / 2,
  };
}

/** The patch to use when the child leaves the choice to the page: the middle ones first. */
export const NICE_ORDER: readonly number[] = [5, 4, 6, 1, 2, 7, 9, 0, 3, 8].slice(0, PATCHES);
