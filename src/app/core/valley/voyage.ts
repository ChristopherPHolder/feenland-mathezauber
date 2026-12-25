import { LandId, LANDS } from './lands';

/**
 * The ship and the lands behind the hills. Every new level star is one piece of a flying ship;
 * when it is finished, everybody can sail to the next land, which stays open for good. What a
 * ship did not need is the start of the next one. Pure rules.
 */

export interface Voyage {
  readonly version: 1;
  /** Pieces of the ship being built. */
  readonly pieces: number;
  /** How many lands are open, in the order of `LANDS`. */
  readonly open: number;
  /** The land the child was in last. */
  readonly here: LandId;
}

/** Pieces a ship needs, for the second land, the third and so on. */
export const SHIP_PIECES: readonly number[] = [25, 40, 55, 70];

export const freshVoyage: Voyage = { version: 1, pieces: 0, open: 1, here: LANDS[0].id };

/** The land the ship is being built for, or null when every land is open. */
export const nextLand = ({ open }: Voyage): LandId | null => LANDS[open]?.id ?? null;
export const shipPieces = ({ open }: Voyage): number => SHIP_PIECES[open - 1] ?? 0;
export const isShipReady = (voyage: Voyage) =>
  !!nextLand(voyage) && voyage.pieces >= shipPieces(voyage);
export const openLands = ({ open }: Voyage): readonly LandId[] =>
  LANDS.slice(0, open).map(({ id }) => id);

/** New level stars, one piece each. With every land open there is no ship to build. */
export function build(voyage: Voyage, stars: number): Voyage {
  const pieces = Math.max(0, Math.floor(stars));
  return pieces && nextLand(voyage) ? { ...voyage, pieces: voyage.pieces + pieces } : voyage;
}

/** Off to the new land. */
export function sail(voyage: Voyage): Voyage {
  const land = nextLand(voyage);
  if (!land || !isShipReady(voyage)) return voyage;
  const pieces = voyage.pieces - shipPieces(voyage);
  return { ...voyage, open: voyage.open + 1, here: land, pieces };
}

/** To a land that is open already. */
export function goTo(voyage: Voyage, land: LandId): Voyage {
  return openLands(voyage).includes(land) ? { ...voyage, here: land } : voyage;
}

const whole = (value: unknown, least: number, most: number) =>
  typeof value === 'number' && Number.isInteger(value)
    ? Math.min(most, Math.max(least, value))
    : least;

export function parseVoyage(raw: unknown): Voyage {
  const from = (typeof raw === 'object' && raw ? raw : {}) as Record<string, unknown>;
  if (from['version'] !== 1) return freshVoyage;
  const voyage: Voyage = {
    version: 1,
    pieces: whole(from['pieces'], 0, 1e6),
    open: whole(from['open'], 1, LANDS.length),
    here: freshVoyage.here,
  };
  return goTo(voyage, from['here'] as LandId);
}
