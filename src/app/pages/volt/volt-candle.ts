import type { VoltLayout } from './volt-layout';
import { houseOf, type RoomCount } from './volt-plans';

/** Where the big candle stands on the table beside the house, in pixels. */
export interface CandleSpot {
  readonly x: number;
  /** Its foot. */
  readonly y: number;
  readonly radius: number;
  /** How high it is while it is new. */
  readonly tall: number;
}
/** The wall of the house is this much wider than its rooms, in the units of the front. */
const WALL = 1.5;

/**
 * With room beside the house a thick candle stands there; on a phone, where the house fills the
 * picture, it is a slim one before the outer wall. It never comes near the cables in the rooms.
 */
export function candleSpot(at: VoltLayout, rooms: RoomCount): CandleSpot {
  const { left, top, scale } = at;
  const house = houseOf(rooms);
  const wall = left - WALL * scale;
  const high = (house.bottom - house.top) * scale;
  const y = top + (house.bottom + 1) * scale;
  const beside = wall > 52;
  const radius = beside ? Math.min(wall * 0.25, 42, high * 0.075) : Math.min(15, Math.max(9, (left - 6) / 2)); // prettier-ignore
  return {
    x: beside ? wall - radius * 1.9 : radius + 4,
    y,
    radius,
    tall: Math.min(radius * (beside ? 12 : 17), high * 0.7),
  };
}
/** How far the candle lights the front of the house, as a share of the first evening light. */
export const lightReach = (gone: number): number => (gone >= 1 ? 0 : 1 - 0.8 * Math.max(0, gone));
/** How bright the night itself still is: the longer the evening, the darker. */
export const nightLight = (gone: number): number => 1 - 0.62 * Math.min(1, Math.max(0, gone));
