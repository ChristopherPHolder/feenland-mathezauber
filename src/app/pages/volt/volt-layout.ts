import { type Dot, houseOf, type RoomCount } from './volt-plans';

/**
 * Where the doll's house stands on the screen. The 3D house, the flat one, the cables and the
 * fingers all use these same places. Its front is measured in the units of `volt-plans.ts`.
 */
export interface VoltNeeds {
  readonly rooms: RoomCount;
  /** The time track lies over the scene. */
  readonly timed: boolean;
}
export interface VoltLayout {
  readonly width: number;
  readonly height: number;
  /** Pixels per unit of the house, and where its corner (left, ceiling of the ground floor) is. */
  readonly scale: number;
  readonly left: number;
  readonly top: number;
}
const DEFAULT = { width: 366, height: 400 };
/** What the time track takes off the top. */
export const trackInset = (height: number): number => (height < 300 ? 40 : 56);
/** The roof over the highest ceiling, the eaves, and the table under the cellar. */
export const ROOF = 15;
export const EAVES = 4;
const TABLE = 4;

export function voltLayout(boxWidth: number, boxHeight: number, needs: VoltNeeds): VoltLayout {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const house = houseOf(needs.rooms);
  const inset = needs.timed ? trackInset(height) : 6;
  const high = house.bottom - house.top + ROOF + TABLE;
  const scale = Math.min((width - 8) / (house.width + 2 * EAVES), (height - inset) / high);
  const spare = height - inset - high * scale;
  return {
    width,
    height,
    scale,
    left: width / 2 - (house.width / 2) * scale,
    top: inset + (ROOF - house.top) * scale + spare * 0.6,
  };
}
/** From the house to the screen and back. */
export const toScreen = ({ scale, left, top }: VoltLayout, [x, y]: Dot): Dot => [
  left + x * scale,
  top + y * scale,
];
export const toHouse = ({ scale, left, top }: VoltLayout, [x, y]: Dot): Dot => [
  (x - left) / scale,
  (y - top) / scale,
];

// ---- Depth --------------------------------------------------------------------------------------------------

/** So many units of the front are one unit of the room. */
export const UNIT = 4;
/** How deep the rooms are, and from how far away and from which height one looks into them. */
export const DEEP = 4.6;
export const DISTANCE = 62;
export const eyeLevel = (rooms: RoomCount): number => houseOf(rooms).top + 6;
/** Where something shows on the front that stands `z` units behind it (z < 0). */
export function behind(rooms: RoomCount, [x, y]: Dot, z: number): Dot {
  const by = DISTANCE / (DISTANCE - z);
  const [cx, cy] = [houseOf(rooms).width / 2, eyeLevel(rooms)];
  return [cx + (x - cx) * by, cy + (y - cy) * by];
}
/** The one who lives in a room stands under the lamp, a little behind the front. */
export const RESIDENT_Z = -1.4;
