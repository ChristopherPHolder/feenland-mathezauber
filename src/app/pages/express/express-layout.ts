import { MIDDLE } from './express-squares';

/**
 * Where everything on the platform goes. The 3D world sets its camera from `viewFor`, the flat
 * fallback draws with `project`, and the page lays its buttons and numbers over the scene with
 * the same numbers, so all three agree to the pixel.
 *
 * World units: x runs along the track with 0 in the middle of the train, y is up from the rails,
 * z comes towards the child. The train is laid out with its engine on the left; `side` turns it
 * round, and everything that is "in front" with it.
 */
export type Side = 'left' | 'right';

export const CAMERA = { fov: 24, tilt: 19 } as const;
/** The size the scene is laid out for before it has been measured (and in tests). */
export const DEFAULT_SIZE = { width: 800, height: 460 } as const;

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const HALF_FOV = Math.tan(radians(CAMERA.fov) / 2);
const SIN = Math.sin(radians(CAMERA.tilt));
const COS = Math.cos(radians(CAMERA.tilt));

/** The engine from its lamp to its coupling, and one carriage with its coupling. */
export const ENGINE = 1.95;
export const PITCH = 1.24;
export const CAR = { width: 1.12, depth: 0.92, floor: 0.42, wall: 0.74, roof: 1.78 } as const;
/** The front of a carriage, where its number and the child's notes are. */
export const CAR_FRONT = CAR.depth / 2;
export const RIDER = 0.52;
/** The platform: its top, the row where everybody waits, and its front edge. */
export const PLATFORM = { y: -0.34, z: 2.15, back: 1.05, front: 2.85 } as const;

/** The freight wagon: crates of one unit on a bed, with a sign on each side. */
export const WAGON = { width: 4.1, bed: 0.98, crate: 1, sign: 0.62 } as const;

export interface View {
  readonly mode: 'seat' | 'square';
  /** Carriages of the train. */
  readonly size: number;
  readonly side: Side;
  /** Luggage stands on the roofs in this riddle. */
  readonly bags: boolean;
  readonly width: number;
  readonly height: number;
  /** From its nose to its last buffer. */
  readonly length: number;
  readonly distance: number;
  /** Pixels the picture is moved up by, so what matters stands well in it. */
  readonly shift: number;
}
export interface Scenario {
  readonly mode: 'seat' | 'square';
  readonly size: number;
  readonly side: Side;
  readonly bags?: boolean;
  /** Pixels at the top that the time track takes; the scene keeps clear of them. */
  readonly inset?: number;
}
export interface Point {
  readonly x: number;
  readonly y: number;
}

/** What the time track takes off the top of a scene this high. */
export const trackInset = (height: number): number => (height < 300 ? 42 : 52);

/** A point at height `y` and depth `z` seen from `distance`, before the picture is moved. */
function see(
  distance: number,
  height: number,
  x: number,
  y: number,
  z: number,
): Point & { scale: number } {
  const dy = y - distance * SIN;
  const dz = z - distance * COS;
  const depth = -dy * SIN - dz * COS;
  const upward = dy * COS - dz * SIN;
  const scale = height / (2 * HALF_FOV * depth);
  return { x: x * scale, y: -upward * scale, scale };
}

/** The camera's place, looking at the rails in the middle of the train. */
export const cameraPlace = ({ distance }: Pick<View, 'distance'>) => ({
  x: 0,
  y: distance * SIN,
  z: distance * COS,
});

/** The view that shows the whole train and the platform, as big as the scene allows. */
export function viewFor(width: number, height: number, scenario: Scenario): View {
  const w = width || DEFAULT_SIZE.width;
  const h = height || DEFAULT_SIZE.height;
  const { mode, size, side, bags = false, inset = 0 } = scenario;
  const seat = mode === 'seat';
  const length = seat ? ENGINE + size * PITCH : ENGINE + WAGON.width;
  const high = seat ? (bags ? 2.55 : 2.32) : WAGON.bed + 2 * WAGON.crate + WAGON.sign + 0.12;
  const low = seat ? { y: PLATFORM.y - 0.08, z: PLATFORM.z + 0.3 } : { y: -0.2, z: 1.2 };
  const measure = (distance: number) => {
    const top = see(distance, h, length / 2, high, seat ? 0.4 : 0.5);
    const middle = see(distance, h, length / 2, 0.9, 0.5);
    const bottom = see(distance, h, length / 2, low.y, low.z);
    return { top: top.y, bottom: bottom.y, across: 2 * middle.x };
  };
  let near = 2;
  let far = 120;
  for (let step = 0; step < 40; step++) {
    const distance = (near + far) / 2;
    const { top, bottom, across } = measure(distance);
    if (bottom - top > (h - inset) * 0.965 || across > w * 0.965) near = distance;
    else far = distance;
  }
  const { top, bottom } = measure(far);
  // Where there is room to spare, two thirds of it are sky.
  const spare = h - inset - (bottom - top);
  const shift = h / 2 - (h - spare * 0.34 - bottom);
  return { mode, size, side, bags, width: w, height: h, length, distance: far, shift };
}

/** A world point on screen, in pixels from the scene's top left: the pinhole camera of Three.js. */
export function project(view: View, x: number, y: number, z = 0): Point & { scale: number } {
  const point = see(view.distance, view.height, x, y, z);
  return {
    x: view.width / 2 + point.x,
    y: view.height / 2 + point.y - view.shift,
    scale: point.scale,
  };
}

/** The other way round: what lies under a pixel in the plane at depth `z`. */
export function unproject(view: View, px: number, py: number, z: number): Point {
  const f = view.height / (2 * HALF_FOV);
  const right = (px - view.width / 2) / f;
  const up = -(py + view.shift - view.height / 2) / f;
  const eye = cameraPlace(view);
  // One step forward along the camera, leaned by the pixel's place in the picture.
  const dy = -SIN + up * COS;
  const dz = -COS - up * SIN;
  const steps = (z - eye.z) / dz;
  return { x: right * steps, y: eye.y + dy * steps };
}

/** Turns a place along the train into world x: the engine may stand on the right. */
export const along = ({ side, length }: Pick<View, 'side' | 'length'>, from: number): number =>
  (from - length / 2) * (side === 'left' ? 1 : -1);

export const carX = (view: View, car: number): number => along(view, ENGINE + (car + 0.5) * PITCH);
export const engineX = (view: View): number => along(view, ENGINE / 2);
export const wagonX = (view: View): number => along(view, ENGINE + WAGON.width / 2 + 0.06);

/** How far apart everybody waits; the row is always under the train. */
export function waitPitch(view: View, count: number): number {
  // The platform is nearer to the child than the train, so the same width looks wider there.
  const nearer =
    project(view, 0, PLATFORM.y, PLATFORM.z).scale / project(view, 0, 0.9, CAR_FRONT).scale;
  return Math.min(1.34, view.length / nearer / Math.max(1, count));
}
export const waitX = (view: View, index: number, count: number): number =>
  (index - (count - 1) / 2) * waitPitch(view, count);

/** The middle of a field of the freight wagon: crates 0 to 3, the signs, and the one in the middle. */
export function fieldSpot(view: View, field: number): { x: number; y: number; z: number } {
  const x = wagonX(view);
  const half = WAGON.crate / 2;
  const low = WAGON.bed;
  const middle = low + WAGON.crate;
  const far = WAGON.crate + WAGON.sign / 2 + 0.1;
  const z = 0.5;
  switch (field) {
    case 0:
      return { x: x - half, y: middle + half, z };
    case 1:
      return { x: x + half, y: middle + half, z };
    case 2:
      return { x: x - half, y: low + half, z };
    case 3:
      return { x: x + half, y: low + half, z };
    case 4:
      return { x, y: low + 2 * WAGON.crate + WAGON.sign / 2 + 0.02, z };
    case 5:
      return { x: x + far, y: middle, z };
    case 6:
      return { x, y: low - WAGON.sign / 2 - 0.05, z: z + 0.12 };
    case MIDDLE:
      return { x, y: middle, z: z + 0.1 };
    default:
      return { x: x - far, y: middle, z };
  }
}

// ---- Boxes for the page ---------------------------------------------------------------------------------

/** A box over the scene in percent of it. */
export interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}
/** No target is smaller than a fingertip. */
const FINGER = 44;

function box(view: View, middle: Point, width: number, height: number, least = FINGER): Box {
  const w = Math.max(least, width);
  const h = Math.max(least, height);
  // A finger's width near the edge of a small picture stays inside it.
  const inside = (from: number, size: number, all: number) =>
    Math.max(0, Math.min(from, all - size));
  return {
    left: (inside(middle.x - w / 2, w, view.width) / view.width) * 100,
    top: (inside(middle.y - h / 2, h, view.height) / view.height) * 100,
    width: (w / view.width) * 100,
    height: (h / view.height) * 100,
  };
}
function span(view: View, x: number, low: number, high: number, z: number, wide: number): Box {
  const top = project(view, x, high, z);
  const bottom = project(view, x, low, z);
  const middle = { x: (top.x + bottom.x) / 2, y: (top.y + bottom.y) / 2 };
  return box(view, middle, wide * bottom.scale, bottom.y - top.y);
}

/** The carriage with whoever sits in it. */
export const carBox = (view: View, car: number): Box =>
  span(view, carX(view, car), 0.02, CAR.roof + 0.04, CAR_FRONT, PITCH * 0.98);
/** The roof of a carriage, where luggage stands. */
export const roofBox = (view: View, car: number): Box =>
  span(view, carX(view, car), CAR.roof + 0.05, CAR.roof + 0.78, 0.2, PITCH * 0.98);
/** The strip on a carriage's side: its number, a tag, or the child's notes. */
export function plateBox(view: View, car: number): Box {
  const at = project(view, carX(view, car), (CAR.wall + 0.2) / 2, CAR_FRONT);
  return box(view, at, CAR.width * 0.94 * at.scale, 0.5 * at.scale, 0);
}
/** Whoever waits on the platform. */
export const waitBox = (view: View, index: number, count: number): Box =>
  span(
    view,
    waitX(view, index, count),
    PLATFORM.y - 0.05,
    PLATFORM.y + 1.15,
    PLATFORM.z,
    waitPitch(view, count) * 0.98,
  );
export function fieldBox(view: View, field: number): Box {
  const { x, y, z } = fieldSpot(view, field);
  const at = project(view, x, y, z);
  const size = field < 4 ? WAGON.crate * 0.94 : WAGON.sign;
  // The sign in the middle is never tapped, and must leave the four crates around it free.
  if (field === MIDDLE) return box(view, at, size * 0.92 * at.scale, size * 0.8 * at.scale, 0);
  return box(view, at, (field < 4 ? size : size * 1.16) * at.scale, size * at.scale, FINGER);
}
/** The sign that says where the front is, over the roof of the engine. */
export function frontSpot(view: View): Point {
  const at = project(view, engineX(view), 2.08, 0);
  return { x: (at.x / view.width) * 100, y: (at.y / view.height) * 100 };
}

/** The carriage under a point of the scene (in percent), or null beside the train. */
export function carAt(view: View, x: number, y: number): number | null {
  const reach = view.bags ? CAR.roof + 0.9 : CAR.roof + 0.35;
  for (let car = 0; car < view.size; car++) {
    const { left, width } = carBox(view, car);
    const top = (project(view, carX(view, car), reach, CAR_FRONT).y / view.height) * 100;
    const bottom = (project(view, carX(view, car), -0.12, CAR_FRONT).y / view.height) * 100;
    if (x >= left && x <= left + width && y >= top && y <= bottom) return car;
  }
  return null;
}
