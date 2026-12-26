import { type Gate, lineOf } from './maze-board';

/**
 * Where everything lies on the screen. A piece of floor is one unit wide at height 0, the middle of
 * the library at the origin, and the camera looks down on it from the front. The 3D world, the
 * flat scene and the buttons over them all use this one projection.
 */
export const PITCH = (62 * Math.PI) / 180;
/** From the camera to the floor: far away, so the pieces at the back stay big. */
export const DISTANCE = 40;
const [SIN, COS] = [Math.sin(PITCH), Math.cos(PITCH)];
/** Room for the arrows round the floor, and behind it for heads and books. */
export const EDGE = 0.86;
/** Behind the floor the arrows stand further off: a book in the last row is that high. */
const BEHIND = 0.86;
const BACK = BEHIND + 0.4;
const BIGGEST = 165;

export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Spot {
  readonly x: number;
  readonly z: number;
}
export interface Layout {
  readonly width: number;
  readonly height: number;
  readonly size: number;
  /** Pixels per unit at the middle of the floor, and where that middle shows. */
  readonly scale: number;
  readonly cx: number;
  readonly cy: number;
}

/** A point of the world on the screen. */
export function project(at: Layout, x: number, y: number, z: number): Point & { near: number } {
  // What is nearer to the camera looks bigger, by this much.
  const near = DISTANCE / (DISTANCE - y * SIN - z * COS);
  return {
    x: at.cx + at.scale * x * near,
    y: at.cy - at.scale * (y * COS - z * SIN) * near,
    near,
  };
}
export const spotOf = ({ size }: Pick<Layout, 'size'>, cell: number): Spot => ({
  x: (cell % size) - (size - 1) / 2,
  z: Math.floor(cell / size) - (size - 1) / 2,
});

const DEFAULT = { width: 366, height: 400 };
/**
 * What the time track takes off the top of the scene. On a phone held sideways it runs beside the
 * books of the round instead.
 */
export const trackInset = (width: number, height: number): number =>
  height < 340 && width > 480 ? 0 : height < 300 ? 40 : 54;

export function layoutFor(
  boxWidth: number,
  boxHeight: number,
  size: number,
  { timed = false }: { readonly timed?: boolean } = {},
): Layout {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const inset = timed ? trackInset(width, height) : 0;
  const unit = { width, height, size, scale: 1, cx: 0, cy: 0 };
  const half = size / 2;
  const top = project(unit, 0, 0, -half - BACK).y;
  const bottom = project(unit, 0, 0, half + EDGE).y;
  const wide = project(unit, half + EDGE, 0, half - 0.5).x;
  const free = height - inset - 4;
  const scale = Math.min((width - 4) / 2 / wide, free / (bottom - top), BIGGEST);
  return {
    ...unit,
    scale,
    cx: width / 2,
    cy: inset + 2 + (free - scale * (bottom - top)) / 2 - scale * top,
  };
}

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
/** The box of a piece of floor on the screen, for its button. */
export function cellBox(at: Layout, cell: number): Box {
  const { x, z } = spotOf(at, cell);
  const from = project(at, x - 0.5, 0, z - 0.5);
  const to = project(at, x + 0.5, 0, z + 0.5);
  const left = Math.min(from.x, project(at, x - 0.5, 0, z + 0.5).x);
  return { x: left, y: from.y, width: to.x - left, height: to.y - from.y };
}
/** Where the arrow for a line stands: the middle of its button, and how big that is. */
export function gateAt(at: Layout, gate: Gate): Point & { readonly size: number } {
  const first = spotOf(at, lineOf({ size: at.size }, gate)[0]!);
  const out = 0.5 + (gate.lie === 'col' && gate.way > 0 ? BEHIND : EDGE / 2);
  const spot =
    gate.lie === 'row'
      ? { x: first.x - gate.way * out, z: first.z }
      : { x: first.x, z: first.z - gate.way * out };
  const { x, y, near } = project(at, spot.x, 0, spot.z);
  return { x, y, size: Math.min(68, Math.max(32, at.scale * near * 0.72)) };
}
/** Where a piece that is pushed over this edge comes from, or goes to. */
export function outside(at: Pick<Layout, 'size'>, gate: Gate, end: 'in' | 'out'): Spot {
  const line = lineOf(at, gate);
  const { x, z } = spotOf(at, end === 'in' ? line[0]! : line.at(-1)!);
  const step = end === 'in' ? -gate.way : gate.way;
  return gate.lie === 'row' ? { x: x + step, z } : { x, z: z + step };
}
