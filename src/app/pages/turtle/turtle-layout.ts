/**
 * Where everything lies on the screen. The spots of the shell are one unit apart at height 0, its
 * middle at the origin, and the camera looks down on them from the front. The 3D world, the flat
 * scene and the buttons over them all use this one projection, so a finger on a spot is a finger
 * on that spot at every size of the screen.
 */
export const PITCH = (56 * Math.PI) / 180;
/** From the camera to the shell: far away, so the spots at the back stay big. */
export const DISTANCE = 34;
export const SIN = Math.sin(PITCH);
export const COS = Math.cos(PITCH);
/** From the last field to the edge of the shell. */
export const RIM = 0.42;
const BIGGEST = 118;

export interface Grid {
  readonly cols: number;
  readonly rows: number;
}
export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Neighbour {
  readonly x: number;
  readonly z: number;
  readonly size: number;
}
export interface Layout {
  readonly width: number;
  readonly height: number;
  readonly grid: Grid;
  /** Pixels per unit at the middle of the shell, and where that middle shows. */
  readonly scale: number;
  readonly cx: number;
  readonly cy: number;
  /** The turtle looks to the right, where the box is wide and low; else towards the child. */
  readonly aside: boolean;
  /** Where the neighbour swims, and how big it looks beside this one. */
  readonly rival: Neighbour | null;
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
export const spotAt = ({ cols, rows }: Grid, spot: number): { x: number; z: number } => ({
  x: (spot % cols) - (cols - 1) / 2,
  z: Math.floor(spot / cols) - (rows - 1) / 2,
});

const DEFAULT = { width: 366, height: 420 };
/** What the time track takes off the top of a scene this high. */
export const trackInset = (height: number): number => (height < 300 ? 40 : 52);
/** How far the head and the flippers reach past the shell. */
export const HEAD = 1.45;
const FLIPPER = 0.62;
const TREES = 0.75;

export function layoutFor(
  boxWidth: number,
  boxHeight: number,
  grid: Grid,
  { timed = false, rival = false }: { timed?: boolean; rival?: boolean } = {},
): Layout {
  const width = boxWidth || DEFAULT.width;
  const full = boxHeight || DEFAULT.height;
  const inset = timed ? trackInset(full) : 0;
  const height = full - inset;
  const halfWide = grid.cols / 2 + RIM;
  const halfDeep = grid.rows / 2 + RIM;
  const pad = Math.min(10, height * 0.025);
  const fit = (aside: boolean): Layout => {
    const size = aside ? 0.6 : 0.46;
    const beside: Neighbour | null = !rival
      ? null
      : aside
        ? { x: -(halfWide + FLIPPER + 0.35 + (halfWide + FLIPPER * 0.6) * size), z: -0.35, size }
        : { x: 0, z: -(halfDeep + 0.5 + halfDeep * size), size };
    const unit = { grid, width, height: full, aside, rival: beside, scale: 1, cx: 0, cy: 0 };
    const top =
      beside && !aside
        ? project(unit, 0, TREES * size, beside.z - halfDeep * size - 0.1).y
        : project(unit, 0, TREES, -halfDeep).y;
    const bottom = project(unit, 0, 0, halfDeep + (aside ? FLIPPER * 0.55 : HEAD)).y;
    const right = halfWide + (aside ? HEAD : FLIPPER);
    const left =
      beside && aside ? beside.x - (halfWide + FLIPPER * 0.6) * size : -halfWide - FLIPPER;
    const scale = Math.min(
      (width - 2 * pad) / (right - left),
      (height - 2 * pad) / (bottom - top),
      BIGGEST,
    );
    const spare = height - 2 * pad - scale * (bottom - top);
    return {
      ...unit,
      scale,
      cx: width / 2 - (scale * (right + left)) / 2,
      cy: inset + pad + spare / 2 - scale * top,
    };
  };
  const facing = fit(false);
  const sideways = fit(true);
  return sideways.scale > facing.scale * 1.04 ? sideways : facing;
}

/** The box of a spot on the screen, for its button. */
export function spotBox(at: Layout, spot: number) {
  const { x, z } = spotAt(at.grid, spot);
  const middle = project(at, x, 0, z);
  const width = at.scale * middle.near;
  const height = width * SIN;
  return { x: middle.x - width / 2, y: middle.y - height / 2, width, height };
}
/** The spot under a finger, or null beside the shell. */
export function spotUnder(at: Layout, point: Point): number | null {
  const { cols, rows } = at.grid;
  let best: number | null = null;
  let least = Infinity;
  for (let spot = 0; spot < cols * rows; spot++) {
    const box = spotBox(at, spot);
    const dx = Math.abs(point.x - box.x - box.width / 2) / box.width;
    const dy = Math.abs(point.y - box.y - box.height / 2) / box.height;
    const away = Math.max(dx, dy);
    // A little past the edge still counts: small fingers are not exact.
    if (away < 0.85 && away < least) [best, least] = [spot, away];
  }
  return best;
}
