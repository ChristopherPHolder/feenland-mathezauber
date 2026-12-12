/**
 * The hero's treehouse room as a shared scene contract: where every spot stands in the 3D room and
 * where it lands on screen. The 3D world builds its furniture under these spots, the page puts
 * a button over each one, and the flat fallback draws the same room, so all three line up.
 *
 * Plain maths only, no Three.js: the page uses it without downloading the 3D world.
 */

/** Where a treat can stand. */
export type RoomSurface = 'sill' | 'shelf' | 'bed' | 'table' | 'floor';

export interface RoomSpot {
  readonly id: string;
  readonly surface: RoomSurface;
  /** The point the treat stands on, in world units: x right, y up, z towards the camera. */
  readonly at: readonly [number, number, number];
}

/** The stage's width over its height; the page fixes the box to it. */
export const ROOM_ASPECT = 1.2;

/** One fixed camera, so a spot's screen position never depends on the device. */
export const ROOM_CAMERA = {
  position: [0, 2.35, 6.9] as const,
  target: [0, 1.3, 0] as const,
  /** Vertical field of view in degrees. */
  fov: 38,
};

/** Heights of the furniture tops; the 3D world builds to these. */
export const SILL_Y = 1.86;
export const SHELF_Y = [2.78, 1.8] as const;
export const BED_Y = 0.62;
export const TABLE_Y = 0.8;

/** The window sill and bookcase stand against the back wall; the bed and table in front. */
export const WALL_Z = -1.85;
export const BED_Z = 0.25;
export const TABLE_Z = 0.55;

export const ROOM_SPOTS: readonly RoomSpot[] = [
  { id: 'sill-1', surface: 'sill', at: [-2.3, SILL_Y, WALL_Z] },
  { id: 'sill-2', surface: 'sill', at: [-1.2, SILL_Y, WALL_Z] },
  { id: 'shelf-1', surface: 'shelf', at: [0.75, SHELF_Y[0], WALL_Z] },
  { id: 'shelf-2', surface: 'shelf', at: [1.65, SHELF_Y[0], WALL_Z] },
  { id: 'shelf-3', surface: 'shelf', at: [2.55, SHELF_Y[0], WALL_Z] },
  { id: 'shelf-4', surface: 'shelf', at: [0.75, SHELF_Y[1], WALL_Z] },
  { id: 'shelf-5', surface: 'shelf', at: [1.65, SHELF_Y[1], WALL_Z] },
  { id: 'shelf-6', surface: 'shelf', at: [2.55, SHELF_Y[1], WALL_Z] },
  { id: 'bed-1', surface: 'bed', at: [-2.15, BED_Y, BED_Z + 0.1] },
  { id: 'bed-2', surface: 'bed', at: [-1.15, BED_Y, BED_Z + 0.1] },
  { id: 'table-1', surface: 'table', at: [0.35, TABLE_Y, TABLE_Z] },
  { id: 'table-2', surface: 'table', at: [1.2, TABLE_Y, TABLE_Z] },
  { id: 'floor-1', surface: 'floor', at: [-0.45, 0, 1.75] },
  { id: 'floor-2', surface: 'floor', at: [1.6, 0, 1.75] },
];

export type RoomSpotId = string;

export const ROOM_SPOT_IDS: readonly RoomSpotId[] = ROOM_SPOTS.map((spot) => spot.id);

type Vec = readonly [number, number, number];
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec): Vec => {
  const length = Math.hypot(...a);
  return [a[0] / length, a[1] / length, a[2] / length];
};

/**
 * Where a world point lands on the stage, as shares of its width and height from the top left,
 * seen through `ROOM_CAMERA` (the same maths as a Three.js perspective camera).
 */
export function projectRoom(point: Vec, aspect = ROOM_ASPECT): { x: number; y: number } {
  const forward = unit(sub(ROOM_CAMERA.target, ROOM_CAMERA.position));
  const right = unit(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const offset = sub(point, ROOM_CAMERA.position);
  const depth = dot(offset, forward);
  const half = Math.tan((ROOM_CAMERA.fov * Math.PI) / 360);
  const ndcX = dot(offset, right) / (depth * half * aspect);
  const ndcY = dot(offset, up) / (depth * half);
  return { x: (ndcX + 1) / 2, y: (1 - ndcY) / 2 };
}

/** How big a treat standing at a spot looks, relative to one standing at the table. */
export function spotScale(spot: RoomSpot): number {
  const forward = unit(sub(ROOM_CAMERA.target, ROOM_CAMERA.position));
  const depth = (at: Vec) => dot(sub(at, ROOM_CAMERA.position), forward);
  return depth([0, TABLE_Y, TABLE_Z]) / depth(spot.at);
}
