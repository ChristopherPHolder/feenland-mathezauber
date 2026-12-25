import type { AwakeFrame } from './awake-frame';

/**
 * Where every window is on the screen. A window with its bit of wall is one unit wide, the front of
 * the house stands in the plane z = 0 with its middle at the origin, and the camera looks at it
 * from the front and a little from above. The 3D world, the flat scene and the buttons over them
 * all use this one projection, so a finger on a window is a finger on that window at every size of
 * the screen.
 */
export const PITCH = (4 * Math.PI) / 180;
/** From the camera to the house. */
export const DISTANCE = 46;
const SIN = Math.sin(PITCH);
const COS = Math.cos(PITCH);

/** Wall beside the outer windows, and how far the roof sticks out over it. */
export const WALL = 0.22;
export const EAVES = 0.3;
/** From the lowest windows to the grass, and the grass itself. */
export const BASE = 0.34;
const LAWN = 0.3;
/** The ridge of the roof leans this far to the right: the house is a crooked one. */
export const LEAN = 0.22;
/** Over the roof: the chimney and somebody who flies by. */
const AIR = 0.5;
const BIGGEST = 118;
/** Houses with more windows than this show numbers instead of faces. */
export const FACES = 20;

export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Layout {
  readonly width: number;
  readonly height: number;
  /** Pixels per unit in the middle of the house, and where that middle shows. */
  readonly scale: number;
  readonly cx: number;
  readonly cy: number;
  readonly count: number;
  readonly cols: number;
  readonly floors: number;
  /** From one floor to the next. */
  readonly floor: number;
  /** The upper end of the top floor, the ridge of the roof, and the grass. */
  readonly top: number;
  readonly ridge: number;
  readonly ground: number;
  /** Only numbers in the windows: there are too many for faces. */
  readonly tiny: boolean;
}

/** A point of the world on the screen. */
export function project(at: Layout, x: number, y: number, z = 0): Point & { near: number } {
  const near = DISTANCE / (DISTANCE - y * SIN - z * COS);
  return {
    x: at.cx + at.scale * x * near,
    y: at.cy - at.scale * (y * COS - z * SIN) * near,
    near,
  };
}

const DEFAULT = { width: 366, height: 420 };
/** What the time track takes off the top of a scene this high. */
export const trackInset = (height: number): number => (height < 300 ? 40 : 52);

/** Under the house: the row with the questions asked so far. */
export const footOf = (height: number): number => (height < 300 ? 32 : 40);

type House = Pick<AwakeFrame, 'floors' | 'cols' | 'fixed' | 'plates'>;
/** The shapes a house can have: one whose numbers go on from floor to floor keeps its own. */
function shapesOf({ floors, cols, fixed }: House): readonly (readonly [number, number])[] {
  const count = floors * cols;
  if (fixed) return [[cols, floors]];
  return Array.from({ length: 9 }, (_, n) => n + 2)
    .filter((wide) => count % wide === 0 && count / wide > 1)
    .map((wide) => [wide, count / wide] as const);
}

export function layoutFor(
  boxWidth: number,
  boxHeight: number,
  house: House,
  { timed = false }: { timed?: boolean } = {},
): Layout {
  const width = boxWidth || DEFAULT.width;
  const full = boxHeight || DEFAULT.height;
  const inset = timed ? trackInset(full) : 0;
  const pad = Math.min(6, full * 0.015);
  const [w, h] = [width - 2 * pad, full - inset - footOf(full) - 2 * pad];
  const count = house.floors * house.cols;
  const tiny = count > FACES;
  const [low, high] = tiny ? [0.56, 1.2] : house.plates ? [1.26, 1.6] : [1.04, 1.3];
  // Where the picture is low, the roof is a flat one: the windows get the room.
  const flat = w > h * 1.5 ? 0.62 : 1;
  const shapes = shapesOf(house).map(([cols, floors]) => {
    const roof = Math.min(1.1, 0.62 + cols * 0.09) * flat;
    const across = cols + 2 * (WALL + EAVES);
    const rest = roof + AIR * flat + BASE + LAWN * flat;
    // Floors may be a little higher or lower, whichever fills the picture better.
    const best = (h * across) / w - rest;
    const floor = Math.min(high, Math.max(low, best / floors));
    const scale = Math.min(w / across, h / (floors * floor + rest), BIGGEST);
    return { cols, floors, roof, rest, floor, scale };
  });
  const { cols, floors, roof, rest, floor, scale } = shapes.reduce((a, b) =>
    b.scale > a.scale * 1.02 ? b : a,
  );
  const top = (floors * floor) / 2;
  const over = h - (floors * floor + rest) * scale;
  return {
    width,
    height: full,
    scale,
    cx: width / 2,
    // What is left over goes mostly above, into the night.
    cy: inset + pad + over * 0.7 + (top + roof + AIR * flat) * scale,
    count,
    cols,
    floors,
    floor,
    top,
    ridge: top + roof,
    ground: -top - BASE,
    tiny,
  };
}

/** The middle of a window with its bit of wall. The first ones are on the ground floor, on the left. */
export function windowAt({ cols, floor, top }: Layout, id: number): Point {
  const up = Math.floor(id / cols);
  return { x: (id % cols) - (cols - 1) / 2, y: (up + 0.5) * floor - top };
}
/** The opening of a window, from its middle, and the plate with the number under it. */
export function openingOf({ tiny, floor }: Layout, plates: boolean) {
  if (tiny) return { wide: 0.84, high: floor - 0.16, y: 0, plate: 0 };
  const plate = plates ? 0.42 : 0;
  const high = floor - 0.24 - plate;
  return { wide: 0.8, high, y: plate / 2 + 0.02, plate };
}

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
export function windowBox(at: Layout, id: number): Box {
  const { x, y } = windowAt(at, id);
  const from = project(at, x - 0.49, y + at.floor / 2 - 0.02);
  const to = project(at, x + 0.49, y - at.floor / 2 + 0.02);
  return { x: from.x, y: from.y, width: to.x - from.x, height: to.y - from.y };
}

/** How big somebody is who looks out of a window: their picture is one unit wide at size 1. */
export const faceSize = ({ wide, high }: { wide: number; high: number }): number =>
  Math.min(wide * 0.98, high * 1.02);
/** Where only numbers show, the one who is found leans far out, this big. */
export const FOUND_SIZE = 1.9;

/** Flora's place in the air, and the one at a window where she reads. */
export const floraAt = (at: Layout): Point => ({
  x: -Math.max(0.6, at.cols / 2 - 0.35),
  y: at.ridge - 0.12,
});
export function readsAt(at: Layout, id: number): Point & { side: 1 | -1 } {
  const { x, y } = windowAt(at, id);
  const side = x > 0 ? -1 : 1;
  return { x: x + side * 0.86, y: y + 0.06, side };
}
/** The magpie sits on the chimney, in the middle: the points and the clock are at the sides. */
export const chimneyAt = (at: Layout): Point => ({
  x: 0.04 * at.cols + LEAN,
  y: at.ridge,
});
/** The moon goes down as the sun comes up; both far behind the house. */
export function skyAt(at: Layout, dawn: number): { moon: Point; sun: Point } {
  const half = at.width / at.scale / 2;
  const high = at.cy / at.scale;
  return {
    moon: { x: half * 0.76, y: high * 0.48 - dawn * 0.5 * high },
    sun: { x: -half * 0.7, y: at.ground - 0.9 + dawn * 1.9 },
  };
}
