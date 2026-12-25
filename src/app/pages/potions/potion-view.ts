import { shelfSpot } from './potion-frame';

/**
 * Where everything is on the screen. The 3D workshop, its flat picture and the buttons over the
 * bottles use these same places, so a finger on a bottle is a finger on that bottle.
 */
export interface Place {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}
/** The cauldron, and the shelf with the bottles in front of it. */
export const POT_Z = -0.7;
export const SHELF_Z = 2.1;
export const SHELF_WIDTH = 6.6;
/** How much bigger than the flat picture's bottles the 3D ones are drawn. */
export const BOTTLE_SIZE = 1.4;
/** From the shelf to the top of the cork. */
const BOTTLE_HIGH = 1.6 * BOTTLE_SIZE;
const BOTTLE_WIDE = 0.94 * BOTTLE_SIZE;
/** A picked bottle hops up by this much. */
export const LIFT = 0.5;
/** Where bottle `index` of `count` stands along the shelf. */
export const spotX = (index: number, count: number): number =>
  (shelfSpot(index, count) - 0.5) * SHELF_WIDTH;

/** What must stay on screen: Olli and its stump, the number sign, the shelf and its bottles. */
const FRAME: readonly Place[] = [
  { x: -4.3, y: 0, z: -1.8 },
  { x: -3.7, y: 3.05, z: -1.8 },
  { x: 0, y: 3.55, z: POT_Z },
  { x: -3.7, y: 0, z: SHELF_Z + 0.7 },
  { x: 3.7, y: 0, z: SHELF_Z + 0.7 },
  { x: -SHELF_WIDTH / 2, y: 2, z: SHELF_Z },
  { x: SHELF_WIDTH / 2, y: 2, z: SHELF_Z },
  { x: 3.2, y: 0, z: -1.6 },
  // The top of a bottle pouring over the rim.
  { x: 1.9, y: 3.6, z: POT_Z + 0.25 },
];

const RAD = Math.PI / 180;
/** The camera's field of view, in degrees, and what it looks at. */
export const FOV = 40;
export const LOOKS_AT: Place = { x: 0, y: 1.3, z: 0.4 };
const HALF = Math.tan((FOV / 2) * RAD);

export interface PotionView {
  readonly width: number;
  readonly height: number;
  /** How steeply the camera looks down, in radians, and from how far away. */
  readonly pitch: number;
  readonly distance: number;
  /** How far the picture is shifted, in pixels. */
  readonly dx: number;
  readonly dy: number;
}
const DEFAULT = { width: 366, height: 400 };

/** The time track lies across the top of the board: the picture starts below it. */
export const trackInset = (width: number, height: number): number =>
  height < 330 || width < 480 ? 40 : 50;

export function projectPotion(
  { width, height, pitch, distance, dx, dy }: PotionView,
  { x, y, z }: Place,
): { readonly x: number; readonly y: number; readonly unit: number } {
  const [up, near] = [y - LOOKS_AT.y, z - LOOKS_AT.z];
  const [sin, cos] = [Math.sin(pitch), Math.cos(pitch)];
  /** Pixels per unit at that depth. */
  const unit = height / 2 / ((distance - up * sin - near * cos) * HALF);
  return {
    x: width / 2 + (x - LOOKS_AT.x) * unit - dx,
    y: height / 2 - (up * cos - near * sin) * unit - dy,
    unit,
  };
}

/** As close as fits Olli, the sign and the shelf, then shifted so they sit in the middle. */
export function potionView(boxWidth: number, boxHeight: number, timed: boolean): PotionView {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const inset = timed ? trackInset(width, height) : 0;
  const room = { x: width * 0.94, y: (height - inset) * (inset ? 0.95 : 0.9) };
  // Tall screens look down more steeply, so the floor between cauldron and shelf fills them.
  const pitch = (24 + 20 * Math.max(0, Math.min(1, (1.5 - width / height) / 0.8))) * RAD;
  let view: PotionView = { width, height, pitch, distance: 7, dx: 0, dy: 0 };
  let box = framed(view);
  while ((box.right - box.left > room.x || box.bottom - box.top > room.y) && view.distance < 80) {
    view = { ...view, distance: view.distance * 1.03 };
    box = framed(view);
  }
  return {
    ...view,
    dx: (box.left + box.right) / 2 - width / 2,
    // A little more room above for the steam and the sign's bob.
    dy: (box.top + box.bottom) / 2 - (height + inset) / 2 + height * 0.015,
  };
}
function framed(view: PotionView) {
  const spots = FRAME.map((place) => projectPotion(view, place));
  const [xs, ys] = [spots.map(({ x }) => x), spots.map(({ y }) => y)];
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
  };
}

/** A button over a bottle: its middle and its size in pixels. */
export interface Button {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
/** So that two bottles side by side never share a pixel. */
const roomFor = (count: number, unit: number) =>
  count > 1 ? (spotX(1, count) - spotX(0, count)) * unit - 2 : Infinity;

export function bottleButton(view: PotionView, index: number, count: number): Button {
  const x = spotX(index, count);
  const foot = projectPotion(view, { x, y: 0, z: SHELF_Z });
  const head = projectPotion(view, { x, y: BOTTLE_HIGH, z: SHELF_Z });
  return {
    x: foot.x,
    y: (foot.y + head.y) / 2,
    w: Math.min(Math.max(48, BOTTLE_WIDE * foot.unit), roomFor(count, foot.unit)),
    h: Math.max(48, foot.y - head.y),
  };
}

/** The flat picture: its own units, and where a bottle stands in them. */
export const FLAT = {
  width: 360,
  height: 270,
  left: 30,
  across: 300,
  top: 172,
  foot: 252,
} as const;
export const flatX = (index: number, count: number): number =>
  FLAT.left + FLAT.across * shelfSpot(index, count);
export function flatButton(
  boxWidth: number,
  boxHeight: number,
  timed: boolean,
  index: number,
  count: number,
): Button {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const inset = timed ? trackInset(width, height) : 0;
  const high = height - inset;
  const unit = Math.min(width / FLAT.width, high / FLAT.height);
  const gap = count > 1 ? (flatX(1, count) - flatX(0, count)) * unit - 2 : Infinity;
  return {
    x: width / 2 + (flatX(index, count) - FLAT.width / 2) * unit,
    y: inset + high / 2 + ((FLAT.top + FLAT.foot) / 2 - FLAT.height / 2) * unit,
    w: Math.min(Math.max(48, 58 * unit), gap),
    h: Math.max(48, (FLAT.foot - FLAT.top) * unit),
  };
}
