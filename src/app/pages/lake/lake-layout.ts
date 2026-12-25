/**
 * Where everything lies on the screen. The pads float at height 0, one unit apart, the middle of
 * the lake at the origin; the camera looks down on them from the near shore. The 3D world, the flat
 * scene and the buttons over them all use this one projection, so a finger on a pad is a finger on
 * that pad at every size of the screen.
 */
export const PITCH = (57 * Math.PI) / 180;
/** From the camera to the middle of the lake: far away, so the pads at the back stay big. */
export const DISTANCE = 34;
export const SIN = Math.sin(PITCH);
export const COS = Math.cos(PITCH);
/** Half a pad's width; between two pads there is water. */
export const PAD = 0.455;
/** How high the number sits on a lantern. */
export const LANTERN = 0.34;
/** The rival's jetty lies this far behind the last pads. */
const JETTY = 0.62;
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
  /** The rival's jetty: on the far shore, or beside the pads where the box is wide and low. */
  readonly rival: { readonly x: number; readonly z: number; readonly aside: boolean };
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
export const rivalSize = ({ rows }: Grid): number => 0.76 + (rows - 4) * 0.12;

const DEFAULT = { width: 366, height: 372 };

/** What the time track takes off the top of a scene this high. */
export const trackInset = (height: number): number => (height < 300 ? 40 : 50);

/**
 * Fits the lake and the rival into a box of so many pixels: behind the pads, or beside them.
 * With a timer the strip at the top stays free for the time track.
 */
export function layoutFor(boxWidth: number, boxHeight: number, grid: Grid, timed = false): Layout {
  const width = boxWidth || DEFAULT.width;
  const full = boxHeight || DEFAULT.height;
  const inset = timed ? trackInset(full) : 0;
  const height = full - inset;
  const { cols, rows } = grid;
  const size = rivalSize(grid);
  const pad = Math.min(8, height * 0.02);
  const fit = (rival: Layout['rival']): Layout => {
    const unit = { grid, width, height: full, rival, scale: 1, cx: 0, cy: 0 };
    // The top of the farthest pads, or the rival's head: it leans back, away from the lake.
    const top = Math.min(
      project(unit, 0, 0, -rows / 2).y,
      project(unit, 0, 0.1 + 1.3 * size, rival.z - 0.45 * size).y,
    );
    const front = project(unit, cols / 2, 0, rows / 2 + FRONT);
    const left = rival.aside ? project(unit, rival.x - 0.95 * size, 0, rival.z).x : -front.x;
    const scale = Math.min(
      (width - 2 * pad) / (front.x - left),
      (height - 2 * pad) / (front.y - top),
      BIGGEST,
    );
    const spare = height - 2 * pad - scale * (front.y - top);
    return {
      ...unit,
      scale,
      cx: width / 2 - (scale * (front.x + left)) / 2,
      cy: inset + pad + spare * 0.5 - scale * top,
    };
  };
  const behind = fit({ x: 0, z: -rows / 2 - JETTY, aside: false });
  // A wide, low box has room at the sides and none to spare above.
  // Under a time track it sits a little lower: it hops there.
  const beside = fit({
    x: -cols / 2 - 0.2 - 0.95 * size,
    z: -rows / 2 + (timed ? 1.3 : 1.05) * size,
    aside: true,
  });
  return beside.scale > behind.scale * 1.08 ? beside : behind;
}

/** The water beside the pads, from their border to the edge of the picture: left −1, right 1. */
export function besideThePads({ cx, width, scale, grid }: Layout, side: number) {
  const pads = grid.cols / 2;
  return { pads, wide: Math.max(0, (side < 0 ? cx : width - cx) / scale - pads - 1.2) };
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
