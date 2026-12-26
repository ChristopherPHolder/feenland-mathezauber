import { type Food, roundFood } from './picnic-levels';
import { seatsRound } from './picnic-seats';

/**
 * Where the food on the blanket is on the screen while the camera is close to it. The 3D meadow
 * frames this view, and what a child cuts or reads on the food is laid over it with the same
 * numbers, so a finger on a cut mark is a finger on the pie.
 */

/** The food on the blanket: a pie's radius, a bar's length, and how far to the front they lie. */
export const PIE_RADIUS = 1.15;
export const STRIP_LENGTH = 3.8;
export const FOOD_Z = 0.45;
/** How high the top of each food is over the grass. */
export const FOOD_TOP: Record<Food, number> = { pie: 0.28, cake: 0.5, bar: 0.33, ribbon: 0.1 };

/** "Who gets more?": two round blankets, left and right of the middle, with friends behind them. */
export const SIDE_X = 1.5;
export const MAT_RADIUS = 1.42;
export const RING_SEAT = 1.6;

/** The camera's field of view, in degrees. */
export const FOV = 38;
const HALF = Math.tan(((FOV / 2) * Math.PI) / 180);
/** How steeply the close camera looks down, and the point it looks at. */
const PITCH = 1.06;
const LOOKS_AT = { y: 0.1, z: -0.2 };

export interface Place {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface CloseView {
  readonly width: number;
  readonly height: number;
  /** The camera, on the middle line: how high, and how far to the front. */
  readonly eye: { readonly y: number; readonly z: number };
  readonly look: { readonly y: number; readonly z: number };
  /** How far down the picture is moved, in pixels. */
  readonly shift: number;
}
const DEFAULT = { width: 366, height: 400 };

/** The time track lies across the top of the picture: what matters starts below it. */
export const trackInset = (width: number, height: number): number =>
  height < 330 || width < 480 ? 44 : 54;

/** Pixels on the screen before the division by depth: linear in the place, so planes stay planes. */
function homogeneous(view: CloseView, { x, y, z }: Place): readonly [number, number, number] {
  const pitch = Math.atan2(view.eye.y - view.look.y, view.eye.z - view.look.z);
  const [sin, cos] = [Math.sin(pitch), Math.cos(pitch)];
  const [up, near] = [y - view.eye.y, z - view.eye.z];
  const depth = -up * sin - near * cos;
  const rise = up * cos - near * sin;
  const scale = view.height / 2 / HALF;
  return [
    (view.width / 2) * depth + x * scale,
    (view.height / 2 + view.shift) * depth - rise * scale,
    depth,
  ];
}

export function projectClose(view: CloseView, place: Place) {
  const [x, y, depth] = homogeneous(view, place);
  return { x: x / depth, y: y / depth, unit: view.height / 2 / HALF / depth };
}

/** What has to be on the screen: the food with its ring of marks. */
function framed(food: Food): readonly Place[] {
  const y = FOOD_TOP[food];
  const across = roundFood(food) ? PIE_RADIUS * 1.36 : STRIP_LENGTH / 2 + 0.2;
  const deep = roundFood(food) ? PIE_RADIUS * 1.36 : 0.85;
  return [
    { x: -across, y, z: FOOD_Z },
    { x: across, y, z: FOOD_Z },
    { x: -across * 0.7, y, z: FOOD_Z + deep * 0.8 },
    { x: across * 0.7, y, z: FOOD_Z + deep * 0.8 },
    { x: 0, y, z: FOOD_Z + deep },
    { x: 0, y, z: FOOD_Z - deep },
  ];
}

/** The friend across the food. */
const ACROSS: Place = { x: 0, y: 1.1, z: FOOD_Z - 2.5 };
/** The friends round the food, from feet to ears and from paw to paw. */
function seated(food: Food, friends: number): readonly Place[] {
  return seatsRound(friends, FOOD_Z, roundFood(food)).flatMap(({ x, z, scale }) => [
    { x: x - 0.4 * scale, y: 0.6, z },
    { x: x + 0.4 * scale, y: 0.6, z },
    { x, y: 1.3 * scale, z },
  ]);
}
/** The camera goes back to show every friend, but not so far that the marks get too small. */
const SMALLEST_UNIT = 82;

/** How steeply a camera looks down, and the point it looks at. */
export interface Gaze {
  readonly pitch: number;
  readonly look: { readonly y: number; readonly z: number };
}
const ON_FOOD: Gaze = { pitch: PITCH, look: LOOKS_AT };

/** Where the camera stands to look that way from this far away. */
const from = (
  width: number,
  height: number,
  distance: number,
  { pitch, look }: Gaze,
): CloseView => ({
  width,
  height,
  eye: { y: look.y + Math.sin(pitch) * distance, z: look.z + Math.cos(pitch) * distance },
  look,
  shift: 0,
});

/** The closest view from `start` on that shows all these places between `inset` and `below`. */
export function closest(
  { width, height }: { width: number; height: number },
  places: readonly Place[],
  start: number,
  inset: number,
  below = 0,
  gaze: Gaze = ON_FOOD,
) {
  for (let distance = start; ; distance *= 1.02) {
    const view = from(width, height, distance, gaze);
    const { left, right, top, bottom } = bounds(view, places);
    // The camera looks along the middle: neither side may reach further than half the picture.
    const side = Math.max(width / 2 - left, right - width / 2);
    const fits = side <= width * 0.485 && bottom - top <= (height - inset - below) * 0.96;
    if (fits || distance > 60)
      return {
        distance,
        view: { ...view, shift: (height + inset - below) / 2 - (top + bottom) / 2 },
      };
  }
}
/** A box that is not measured yet counts as a phone's. */
export const measured = (width: number, height: number) => ({
  width: width || DEFAULT.width,
  height: height || DEFAULT.height,
});

/** The camera as close to the food as fits, with the food and the friends in the free part. */
export function closeView(
  food: Food,
  friends: number,
  boxWidth: number,
  boxHeight: number,
  timed: boolean,
): CloseView {
  const box = measured(boxWidth, boxHeight);
  const inset = timed ? trackInset(box.width, box.height) : 0;
  const least = framed(food);
  const near = closest(box, least, 3.5, inset);
  const across = closest(box, [...least, ACROSS], near.distance, inset);
  const all = closest(box, [...least, ACROSS, ...seated(food, friends)], across.distance, inset);
  const big = ({ view }: { view: CloseView }) =>
    projectClose(view, { x: 0, y: FOOD_TOP[food], z: FOOD_Z }).unit >= SMALLEST_UNIT;
  return ([all, across].find(big) ?? near).view;
}

/** The room under the blankets of a comparison for the lower half of their fractions. */
const CHIP = 26;
/** One blanket's places: its left and right edge, its front, and the heads of the friends. */
const matPlaces = (side: number): readonly Place[] => {
  const x = side ? SIDE_X : -SIDE_X;
  return [
    { x: x - MAT_RADIUS, y: 0, z: FOOD_Z },
    { x: x + MAT_RADIUS, y: 0, z: FOOD_Z },
    { x, y: 0, z: FOOD_Z + MAT_RADIUS },
    { x, y: 1, z: FOOD_Z - RING_SEAT },
  ];
};

/** The camera close to the two blankets of a comparison. */
export function pairView(boxWidth: number, boxHeight: number, timed: boolean): CloseView {
  const box = measured(boxWidth, boxHeight);
  const inset = timed ? trackInset(box.width, box.height) : 0;
  return closest(box, [...matPlaces(0), ...matPlaces(1)], 3.5, inset, CHIP).view;
}

/** A box on the scene, in pixels from its corner. */
export interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}
/** Where a finger taps each blanket: from its friends' heads down to its front. */
export function blanketBoxes(view: CloseView): readonly Box[] {
  return [0, 1].map((side) => {
    const { left, right, top, bottom } = bounds(view, matPlaces(side));
    return { left, top, width: right - left, height: bottom + CHIP - top };
  });
}
/** Without 3D: two blankets beside each other under the time track. */
export function flatBlankets(boxWidth: number, boxHeight: number, timed: boolean): readonly Box[] {
  const { width, height } = measured(boxWidth, boxHeight);
  const top = (timed ? trackInset(width, height) : 0) + 8;
  const wide = Math.min(280, (width - 36) / 2);
  const high = Math.min(280, height - top - 10);
  return [0, 1].map((side) => ({
    left: side ? width / 2 + 6 : width / 2 - 6 - wide,
    top: top + (height - top - 10 - high) / 2,
    width: wide,
    height: high,
  }));
}

export function bounds(view: CloseView, places: readonly Place[]) {
  const spots = places.map((place) => projectClose(view, place));
  const [xs, ys] = [spots.map(({ x }) => x), spots.map(({ y }) => y)];
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
  };
}

/** A flat drawing laid on the food: its size in CSS pixels and the transform that lays it there. */
export interface Laid {
  readonly width: number;
  readonly height: number;
  readonly transform: string;
  /** Where a point of the scene (pixels from its corner) is on the drawing, 0 to 1 each way. */
  readonly locate: (x: number, y: number) => { readonly x: number; readonly y: number };
}

/** Drawing units: a food's own box, and the cutting board, which has a rim for the marks. */
const PIE_UNITS = { radius: 44, box: 100, board: 124 };
const STRIP_UNITS = { length: 112, box: 120 };
/** Room above and below a bar on its cutting board, for the finger. */
export const STRIP_ROOM = 52;
const stripHigh = (food: Food) => (food === 'ribbon' ? 16 : 34);

/**
 * The size of a drawing `across` pixels wide: the food by itself, or the cutting board with its
 * marks round it.
 */
function drawing(food: Food, across: number, board: boolean) {
  if (roundFood(food)) return { width: across, height: across };
  return {
    width: across,
    height: (across * stripHigh(food)) / STRIP_UNITS.box + (board ? STRIP_ROOM : 0),
  };
}
/** How wide that drawing is on the blanket. */
const onBlanket = (food: Food, board: boolean) =>
  roundFood(food)
    ? (PIE_RADIUS * (board ? PIE_UNITS.board : PIE_UNITS.box)) / PIE_UNITS.radius
    : (STRIP_LENGTH * STRIP_UNITS.box) / STRIP_UNITS.length;

/** Lays the food's drawing (or its cutting board) exactly on the food in the 3D picture. */
export function layOnFood(view: CloseView, food: Food, board: boolean): Laid {
  const y = FOOD_TOP[food];
  const wide = onBlanket(food, board);
  // As big as it looks, so lines and buttons keep the size they were drawn for.
  const across = Math.round(wide * projectClose(view, { x: 0, y, z: FOOD_Z }).unit);
  const { width, height } = drawing(food, across, board);
  const world = wide / across;
  const corner = homogeneous(view, {
    x: (-width / 2) * world,
    y,
    z: FOOD_Z - (height / 2) * world,
  });
  const right = homogeneous(view, { x: (width / 2) * world, y, z: FOOD_Z - (height / 2) * world });
  const down = homogeneous(view, { x: (-width / 2) * world, y, z: FOOD_Z + (height / 2) * world });
  // Columns: one pixel right on the drawing, one pixel down, and the drawing's corner.
  const c = corner[2];
  const m = [0, 1, 2].map((row) => [
    (right[row] - corner[row]) / width / c,
    (down[row] - corner[row]) / height / c,
    corner[row] / c,
  ]);
  const f = (n: number) => Number(n.toFixed(9));
  const back = inverse(m);
  return {
    width,
    height,
    transform: `matrix3d(${[
      [m[0][0], m[1][0], 0, m[2][0]],
      [m[0][1], m[1][1], 0, m[2][1]],
      [0, 0, 1, 0],
      [m[0][2], m[1][2], 0, m[2][2]],
    ]
      .flat()
      .map(f)
      .join(', ')})`,
    locate: (px, py) => {
      const [u, v, w] = back.map(([a, b, c0]) => a * px + b * py + c0);
      return { x: u / w / width, y: v / w / height };
    },
  };
}

/** Without 3D the drawing itself lies on the flat blanket, as big as fits. */
export function layFlat(
  food: Food,
  board: boolean,
  boxWidth: number,
  boxHeight: number,
  timed: boolean,
): Laid {
  const boxW = boxWidth || DEFAULT.width;
  const boxH = boxHeight || DEFAULT.height;
  const inset = timed ? trackInset(boxW, boxH) : 0;
  const free = boxH - inset;
  const across = Math.round(
    roundFood(food) ? Math.min(boxW * 0.9, free * 0.68) : Math.min(boxW * 0.92, 560),
  );
  const { width, height } = drawing(food, across, board);
  const left = (boxW - width) / 2;
  const top = inset + free * FLAT_MIDDLE - height / 2;
  return {
    width,
    height,
    transform: `translate(${left}px, ${top}px)`,
    locate: (x, y) => ({ x: (x - left) / width, y: (y - top) / height }),
  };
}
/** How far down the free part of the flat picture the food lies. */
export const FLAT_MIDDLE = 0.62;

function inverse(m: readonly (readonly number[])[]): number[][] {
  const [[a, b, c], [d, e, f], [g, h, i]] = m;
  const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  return [
    [e * i - f * h, c * h - b * i, b * f - c * e],
    [f * g - d * i, a * i - c * g, c * d - a * f],
    [d * h - e * g, b * g - a * h, a * e - b * d],
  ].map((row) => row.map((n) => n / det));
}
