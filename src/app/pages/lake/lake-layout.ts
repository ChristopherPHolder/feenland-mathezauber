/**
 * Where everything lies on the screen. The pads float at height 0, one unit apart, the middle of
 * the lake at the origin; the camera looks down on them from the near shore. The 3D world, the flat
 * scene and the buttons over them all use this one projection, so a finger on a pad is a finger on
 * that pad at every size of the screen.
 */
export const PITCH = (57 * Math.PI) / 180;
/** From the camera to the middle of the lake: far away, so the pads at the back stay big. */
export const DISTANCE = 34;
const SIN = Math.sin(PITCH);
const COS = Math.cos(PITCH);
/** Half a pad's width; between two pads there is water. */
export const PAD = 0.455;
/** How high the number sits on a lantern. */
export const LANTERN = 0.34;
/** The rival's jetty lies this far behind the last pads. */
export const JETTY = 0.62;
/** Room for the fireflies in front of the first pads. */
const FRONT = 0.3;
const BIGGEST = 128;

export interface Grid {
  readonly cols: number;
  readonly rows: number;
}
export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Layout {
  readonly width: number;
  readonly height: number;
  readonly grid: Grid;
  /** Pixels per unit in the middle of the lake, and where that middle shows. */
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

export const padSpot = ({ cols, rows }: Grid, pad: number): { x: number; z: number } => ({
  x: (pad % cols) - (cols - 1) / 2,
  z: Math.floor(pad / cols) - (rows - 1) / 2,
});
/** How big the rival sits there: in step with the lake, so it looks the same on a big one. */
export const rivalSize = ({ rows }: Grid): number => 0.86 + (rows - 4) * 0.12;

const DEFAULT = { width: 366, height: 372 };

/** Fits the lake and the rival behind it into a box of so many pixels. */
export function layoutFor(boxWidth: number, boxHeight: number, grid: Grid): Layout {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const unit = { grid, width, height, scale: 1, cx: 0, cy: 0 };
  const back = -grid.rows / 2;
  // The rival's head, over the far shore.
  const top = project(unit, 0, 1.32 * rivalSize(grid), back - JETTY).y;
  const front = project(unit, grid.cols / 2, 0, grid.rows / 2 + FRONT);
  const pad = Math.min(8, height * 0.02);
  const scale = Math.min(
    (width - 2 * pad) / (2 * front.x),
    (height - 2 * pad) / (front.y - top),
    BIGGEST,
  );
  const spare = height - 2 * pad - scale * (front.y - top);
  return { ...unit, scale, cx: width / 2, cy: pad + spare * 0.5 - scale * top };
}

/** The box of a pad on the screen, for its button and its number. */
export function padBox(at: Layout, pad: number, lit = false) {
  const { x, z } = padSpot(at.grid, pad);
  const middle = project(at, x, 0, z);
  const width = 2 * PAD * at.scale * middle.near;
  const height = width * SIN;
  return {
    x: middle.x - width / 2,
    y: middle.y - height / 2,
    width,
    height,
    /** Where the number stands: on the pad, or up on the lantern. */
    label: lit ? project(at, x, LANTERN, z) : middle,
  };
}
