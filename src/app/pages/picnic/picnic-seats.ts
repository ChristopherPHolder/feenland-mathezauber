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
/** Closer round a pie or cake, so a narrow screen shows the friends too while the camera is near. */
const PIE_SEATS = { x: 2.85, z: 2.4 } as const;
const PIE_PLATES = { x: 2.1, z: 1.68 } as const;
/** The widest arc of guests, from the far side round to just past each end (about 200°). */
const ARC = (200 / 180) * Math.PI;
/** Two or three guests sit this far apart, so they spread round the food instead of bunching. */
const WIDEST_STEP = (70 / 180) * Math.PI;

/**
 * Seats for `count` guests round the far side of food at (0, `centreZ`), leaving the near side
 * open for the child: one guest sits across the food, a few spread round it, and up to ten fill
 * an arc from one end to the other. Each faces the food with its plate in front of it.
 */
export function seatsRound(count: number, centreZ: number, pie = false): Seat[] {
  const seats = pie ? PIE_SEATS : SEAT_OVAL;
  const plates = pie ? PIE_PLATES : PLATE_OVAL;
  const step = count > 1 ? Math.min(WIDEST_STEP, ARC / (count - 1)) : 0;
  const scale = count > 8 ? 0.72 : count > 6 ? 0.85 : 1;
  return Array.from({ length: count }, (_, index) => {
    // Angles run clockwise seen from above, 0 straight across the food.
    const angle = (index - (count - 1) / 2) * step;
    return {
      x: Math.sin(angle) * seats.x,
      z: centreZ - Math.cos(angle) * seats.z,
      facing: -angle,
      plateX: Math.sin(angle) * plates.x,
      plateZ: centreZ - Math.cos(angle) * plates.z,
      scale,
    };
  });
}

/**
 * After an uneven cut: the friend with the smallest piece (or none at all) and the one with the
 * biggest. Null when all pieces are the same, or when nobody can say who gets which.
 */
export function enviesAfter({
  foods,
  guests,
}: {
  readonly foods: readonly { readonly sizes: readonly number[] }[];
  readonly guests: readonly unknown[];
}): { readonly from: number; readonly to: number } | null {
  const sizes = foods.length === 1 ? foods[0]!.sizes : [];
  if (sizes.length < 2 || sizes.length > guests.length) return null;
  const got = guests.map((_, index) => sizes[index] ?? 0);
  const [least, most] = [Math.min(...got), Math.max(...got)];
  return most - least < 0.001 ? null : { from: got.indexOf(least), to: got.indexOf(most) };
}
