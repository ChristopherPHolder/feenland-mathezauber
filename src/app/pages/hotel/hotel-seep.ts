import type { HotelLayout, Place } from './hotel-layout';

/**
 * How the guest comes through the wall while the time runs out: first a hand, then more and more of
 * the sheet, and at midnight it is all there. Everything here is in the guest's own box, four units
 * high, with `y` going down as in `hotel-guests`.
 */
export const HAND = { x: -1.35, y: -1.6 } as const;
/** From the hand to the tallest hat on the other side. */
const ALL = 4.4;
/** How far around the hand the guest has come through. */
export const seepRadius = (gone: number): number => {
  if (gone <= 0) return 0;
  // A whole hand is there soon; from then on it comes steadily.
  const first = Math.min(1, gone / 0.06);
  return 0.75 * first + (ALL - 0.75) * gone;
};
/** First you see the wallpaper through it, at midnight you hardly do. */
export const seepOpacity = (gone: number): number => 0.64 + 0.31 * Math.min(1, Math.max(0, gone));
/** The hand comes on the side that is away from the shelf: 1 as it is drawn, -1 mirrored. */
export const seepSide = ({ waits, shelf }: HotelLayout): 1 | -1 => (waits.x < shelf.x ? 1 : -1);

/** Where the guest comes through and waits: before the window, behind the furniture, as big as fits. */
export function waitsAt(
  room: { readonly width: number; readonly top: number; readonly unit: number; readonly floor: number }, // prettier-ignore
  windowX: number,
): Place {
  const { width, top, unit, floor } = room;
  const y = floor - unit * 1.12;
  // The hats reach a little over the box of four.
  const size = Math.min(unit * 2.5, (y - top - 4) / 1.08, width * 0.5);
  const half = size * 0.42;
  return { x: Math.min(width - half, Math.max(half, windowX)), y, size };
}
