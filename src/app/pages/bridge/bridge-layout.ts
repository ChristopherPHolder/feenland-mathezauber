/**
 * Where the river scene's camera stands and where its parts land on screen. The 3D world sets
 * its camera from `viewFor`, the flat fallback draws with `project`, and the page lays its DOM
 * rulers, the sign and the cut slider over the scene with `overlayFor`, so all three agree to
 * the pixel.
 *
 * World units: x runs along the rulers. The ruler under the log is always `RULER_WIDTH` wide,
 * whatever it counts: its zero is at x = -5 and its far end at x = +5, so a step is
 * `RULER_WIDTH / span` wide. The bridge uses the same x for the same step, so a piece cut on the
 * log fits the gap it was cut for; the bridge stands a little further back, so it looks a touch
 * smaller, as in real life. y is up, z comes towards the camera. The camera looks down a long
 * lens from the front and never turns, so every line along x keeps one scale on screen.
 */

export const CAMERA = {
  /** Vertical field of view in degrees: a long lens, so near and far differ little in size. */
  fov: 9,
  /** How steeply the camera looks down, in degrees. */
  tilt: 20,
} as const;

/** World width of the ruler under the log, from its zero to its far end. */
export const RULER_WIDTH = 10;

/** Benno's log on the workbench: its axis, and how thick it is. */
export const LOG = { y: 0.72, z: 1.6, radius: 0.3 } as const;
/** The top of the workbench the log's cradles stand on. */
export const BENCH_TOP = 0.3;
/** Where the DOM ruler under the log hangs: its top edge, at the front of the bench. */
export const LOG_RULER = { y: 0.34, z: 1.96 } as const;

/** The bridge: the top of its deck logs, how thick they are, and its front and back faces. */
export const DECK = { top: 1.9, radius: 0.3, front: -1.2, back: -2.2 } as const;
/** The axis of the piece that mends a gap, lying flush with the deck. */
export const PIECE = { y: DECK.top - DECK.radius, z: (DECK.front + DECK.back) / 2 } as const;
/**
 * Where the DOM ruler across the gap lies: on the deck, its measuring edge (the bottom one) along
 * the deck's top front edge, so the open gap shows right under its marks.
 */
export const GAP_RULER = { y: DECK.top, z: DECK.front } as const;
/** The foot of the sign over the gap: the top of the signpost that stands in the river. */
export const SIGN = { y: 2.4, z: PIECE.z } as const;
/** The share of spare height that goes above the scene (the rest below). */
const SKY_SHARE = 0.7;
/** How far the scene reaches left and right of the middle at the log, in world units. */
const HALF_WIDTH = RULER_WIDTH / 2 + 0.6;

export interface BridgeView {
  /** How far the camera is from the point it looks at. */
  readonly distance: number;
  /** The height of the point it looks at (x and z are 0). */
  readonly y: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** The size the scene is laid out for before it has been measured (and in tests). */
export const DEFAULT_SIZE = { width: 800, height: 420 } as const;

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const HALF_FOV = Math.tan(radians(CAMERA.fov) / 2);
const SIN = Math.sin(radians(CAMERA.tilt));
const COS = Math.cos(radians(CAMERA.tilt));

/** The DOM rulers' height in pixels: marks and numbers need the same room on every screen. */
export function rulerHeight(width: number): number {
  return width < 520 ? 40 : 50;
}

/** The sign's height in pixels, from its foot on the signpost up. */
export function signHeight(width: number): number {
  return width < 520 ? 40 : 50;
}

/** The height the time track takes at the top of the scene, in pixels; 0 without a timer. */
export function trackRoom(timed: boolean | undefined, width: number, height: number): number {
  if (!timed) return 0;
  return width < 440 || height < 330 ? 41 : 52;
}

/** World x of a step on a ruler `span` steps long. */
export function stepX(span: number, step: number): number {
  return -RULER_WIDTH / 2 + (RULER_WIDTH * step) / span;
}

/** The camera's position for a view, in world units. */
export function cameraPlace(view: BridgeView): { x: number; y: number; z: number } {
  return { x: 0, y: view.y + view.distance * SIN, z: view.distance * COS };
}

/**
 * A world point on screen, in pixels from the scene's top left. The same pinhole camera as
 * Three.js: position from `cameraPlace`, looking at (0, view.y, 0), `CAMERA.fov`.
 */
export function project(
  view: BridgeView,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
): Point {
  const dy = y - view.y - view.distance * SIN;
  const dz = z - view.distance * COS;
  const depth = -dy * SIN - dz * COS;
  const upward = dy * COS - dz * SIN;
  const scale = height / (2 * HALF_FOV * depth);
  return { x: width / 2 + x * scale, y: height / 2 - upward * scale };
}

/**
 * The camera that frames the scene: the whole ruler in view with a little bank either side, the
 * sign (DOM, so a fixed height in pixels) under the scene's top edge and the DOM ruler under the
 * log above its bottom edge, as large as fits.
 */
export function viewFor(
  width: number = DEFAULT_SIZE.width,
  height: number = DEFAULT_SIZE.height,
  timed = false,
): BridgeView {
  const w = width || DEFAULT_SIZE.width;
  const h = height || DEFAULT_SIZE.height;
  const pad = {
    side: 4,
    top: signHeight(w) + 6 + trackRoom(timed, w, h),
    bottom: rulerHeight(w) + 8,
  };
  const shown = (view: BridgeView) => ({
    right: project(view, HALF_WIDTH, LOG.y, LOG.z, w, h).x,
    top: project(view, 0, SIGN.y, SIGN.z, w, h).y,
    bottom: project(view, 0, LOG_RULER.y, LOG_RULER.z, w, h).y,
  });
  const fits = (view: BridgeView) => {
    const at = shown(view);
    return at.right <= w - pad.side && at.top >= pad.top && at.bottom <= h - pad.bottom;
  };
  let view: BridgeView = { distance: 40, y: 1.4 };
  // Fit the distance, slide the target until the scene sits in the middle of the free room, and
  // fit again: three passes settle it.
  for (let pass = 0; pass < 3; pass++) {
    let near = 8;
    let far = 260;
    for (let step = 0; step < 30 && far - near > 0.005; step++) {
      const middle = (near + far) / 2;
      if (fits({ ...view, distance: middle })) far = middle;
      else near = middle;
    }
    view = { ...view, distance: far };
    const at = shown(view);
    // Spare height goes mostly above, to the sky (the cloud, the reward card), not to the water.
    const spare = Math.max(0, h - pad.bottom - pad.top - (at.bottom - at.top));
    const off = at.top - (pad.top + spare * SKY_SHARE);
    const perUnit = (h / (2 * HALF_FOV * view.distance)) * COS;
    view = { ...view, y: view.y - off / perUnit };
  }
  return view;
}

/** What the page needs to know about a gap to lay its DOM parts over the scene. */
export interface GapPlace {
  /** Steps across the log's ruler. */
  readonly span: number;
  /** Steps from the ruler's zero to the gap's left post. */
  readonly gapAt: number;
  /** Steps a piece already bridges from the left post. */
  readonly placed: number;
  /** Steps still open. */
  readonly length: number;
}

export interface Overlay {
  /** The ruler under the log: where its zero is, how wide a step is, and its top edge. */
  readonly log: {
    readonly zero: number;
    readonly step: number;
    readonly top: number;
    /** The top and the bottom of the log itself, for the cut line through it. */
    readonly logTop: number;
    readonly logBottom: number;
  };
  /**
   * The ruler across the gap: where the gap's left edge is, how wide a step is there, and the
   * deck's top front edge, which the ruler's measuring (bottom) edge lies along.
   */
  readonly gap: {
    readonly post: number;
    readonly step: number;
    readonly deck: number;
  };
  /** The foot of the sign, centred over the open part of the gap. */
  readonly sign: Point;
}

/** Where the DOM parts go for a gap, in pixels from the scene's top left. */
export function overlayFor(
  place: GapPlace,
  width: number = DEFAULT_SIZE.width,
  height: number = DEFAULT_SIZE.height,
  timed = false,
): Overlay {
  const w = width || DEFAULT_SIZE.width;
  const h = height || DEFAULT_SIZE.height;
  const view = viewFor(w, h, timed);
  const at = (step: number, y: number, z: number) =>
    project(view, stepX(place.span, step), y, z, w, h);
  const logZero = at(0, LOG_RULER.y, LOG_RULER.z);
  const logEnd = at(place.span, LOG_RULER.y, LOG_RULER.z);
  const post = at(place.gapAt, GAP_RULER.y, GAP_RULER.z);
  const far = at(place.gapAt + place.placed + place.length, GAP_RULER.y, GAP_RULER.z);
  const open = at(place.gapAt + place.placed + place.length / 2, SIGN.y, SIGN.z);
  return {
    log: {
      zero: logZero.x,
      step: (logEnd.x - logZero.x) / place.span,
      top: logZero.y,
      logTop: at(0, LOG.y + LOG.radius, LOG.z).y,
      logBottom: at(0, LOG.y - LOG.radius, LOG.z).y,
    },
    gap: {
      post: post.x,
      step: (far.x - post.x) / (place.placed + place.length),
      deck: post.y,
    },
    sign: open,
  };
}
