/** Where a guest sits round the food, the way it faces, and where its plate lies. */
export interface Seat {
  readonly x: number;
  readonly z: number;
  /** The turn about the vertical that makes the guest face the food. */
  readonly facing: number;
  readonly plateX: number;
  readonly plateZ: number;
  /** How big the guest and its plate are, smaller when many crowd round. */
  readonly scale: number;
}

/**
 * The guests sit on an oval round the food, at the blanket's edge; their plates lie on a smaller
 * one inside it, clear of a pie (radius 1.15) and of the corners of a bar (3.8 by 0.9).
 */
export const SEAT_OVAL = { x: 3.5, z: 2.5 } as const;
export const PLATE_OVAL = { x: 2.75, z: 1.7 } as const;
/** The widest arc of guests, from the far side round to just past each end (about 200°). */
const ARC = (200 / 180) * Math.PI;
/** Two or three guests sit this far apart, so they spread round the food instead of bunching. */
const WIDEST_STEP = (70 / 180) * Math.PI;

/**
 * Seats for `count` guests round the far side of food at (0, `centreZ`), leaving the near side
 * open for the child: one guest sits across the food, a few spread round it, and up to ten fill
 * an arc from one end to the other. Each faces the food with its plate in front of it.
 */
export function seatsRound(count: number, centreZ: number): Seat[] {
  const step = count > 1 ? Math.min(WIDEST_STEP, ARC / (count - 1)) : 0;
  const scale = count > 8 ? 0.72 : count > 6 ? 0.85 : 1;
  return Array.from({ length: count }, (_, index) => {
    // Angles run clockwise seen from above, 0 straight across the food.
    const angle = (index - (count - 1) / 2) * step;
    return {
      x: Math.sin(angle) * SEAT_OVAL.x,
      z: centreZ - Math.cos(angle) * SEAT_OVAL.z,
      facing: -angle,
      plateX: Math.sin(angle) * PLATE_OVAL.x,
      plateZ: centreZ - Math.cos(angle) * PLATE_OVAL.z,
      scale,
    };
  });
}
