/**
 * Where everything is in The Little Wilderness. The land goes up in steps: the plants in front, and
 * whoever eats them one step higher, up to the hunters. The 3D world, the flat scene and the bubbles in
 * the page all use these few lines.
 */

/** A camera far away that looks down a little. */
export const PITCH = 0.4;
export const DISTANCE = 60;
/** From one step to the next: how much higher, and how much further back. */
export const RISE = 0.8;
export const DEPTH = 1.35;
/** So wide is a row of plants or animals at most. */
export const ROW = 6.6;
const SIDE = 0.55;
/** The biggest animal, and a bubble over it. */
const TALL = 2.05;
const [UP, OVER] = [Math.cos(PITCH), Math.sin(PITCH)];
const STEP = RISE * UP + DEPTH * OVER;
/** The front edge of the lowest step lies so far under the middle. */
const FRONT = (DEPTH / 2) * OVER + 0.34;

export interface WildLayout {
  readonly width: number;
  readonly height: number;
  /** Pixels per unit, and where the middle of the lowest step is. */
  readonly scale: number;
  readonly cx: number;
  readonly cy: number;
}
export interface LayoutNeeds {
  readonly tiers: number;
  /** The time track runs along the top. */
  readonly timed: boolean;
}
/** Until the scene is measured. */
const DEFAULT = { width: 720, height: 460 };

export function wildLayout(w: number, h: number, { tiers, timed }: LayoutNeeds): WildLayout {
  const width = w || DEFAULT.width;
  const height = h || DEFAULT.height;
  const top = timed ? 52 : 4;
  // Two steps get no bigger animals than three.
  const high = (Math.max(3, tiers) - 1) * STEP + TALL + FRONT;
  const scale = Math.min(width / (ROW + SIDE * 2), (height - top) / high);
  const used = ((tiers - 1) * STEP + TALL + FRONT) * scale;
  // What is left over goes above and below, a little more above.
  const spare = Math.max(0, height - top - used);
  return { width, height, scale, cx: width / 2, cy: height - FRONT * scale - spare * 0.42 };
}

export type Point = readonly [x: number, y: number, z: number];
/** Where a point of the world is on the screen. */
export function onScreen(
  { scale, cx, cy }: WildLayout,
  [x, y, z]: Point,
): readonly [number, number] {
  const near = (scale * DISTANCE) / (DISTANCE - y * OVER - z * UP);
  return [cx + x * near, cy - (y * UP - z * OVER) * near];
}
/** The ground of a step. */
export const groundOf = (tier: number): { readonly y: number; readonly z: number } => ({
  y: tier * RISE,
  z: -tier * DEPTH,
});
