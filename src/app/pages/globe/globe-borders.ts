import { type Random, shuffle } from '../../core/random';
import type { Country, Place } from './globe-geo';
import { around, spotAt } from './globe-geo';
import { BIG_COUNTRIES, EUROPEANS } from './globe-places';

/**
 * Who shares a border on land with whom, for the trips from country to country. Only countries
 * that the globe draws with a line round them take part.
 */
export const NEIGHBOURS = {
  pt: ['es'],
  es: ['pt', 'fr'],
  fr: ['es', 'be', 'de', 'ch', 'it'],
  be: ['fr', 'nl', 'de'],
  nl: ['be', 'de'],
  de: ['nl', 'be', 'fr', 'ch', 'at', 'cz', 'pl', 'dk'],
  dk: ['de'],
  pl: ['de', 'cz'],
  cz: ['de', 'pl', 'at'],
  at: ['de', 'cz', 'hu', 'it', 'ch'],
  ch: ['fr', 'de', 'at', 'it'],
  it: ['fr', 'ch', 'at'],
  hu: ['at', 'hr', 'ro'],
  hr: ['hu'],
  ro: ['hu', 'bg'],
  bg: ['ro', 'gr'],
  gr: ['bg'],
} as const satisfies Partial<Record<Country, readonly Country[]>>;
export type Hopper = keyof typeof NEIGHBOURS;
export const HOPPERS = Object.keys(NEIGHBOURS) as readonly Hopper[];
export const isHopper = (country: Country | null): country is Hopper =>
  !!country && country in NEIGHBOURS;
export const neighboursOf = (country: Hopper): readonly Hopper[] => NEIGHBOURS[country];
export const areNeighbours = (a: Hopper, b: Hopper): boolean => neighboursOf(a).includes(b);

/** So many borders lie between two countries on the shortest way. */
export function bordersBetween(from: Hopper, to: Hopper): number {
  let [edge, seen, far] = [[from], new Set<Hopper>([from]), 0];
  while (!seen.has(to)) {
    edge = edge.flatMap((one) => neighboursOf(one)).filter((one) => !seen.has(one));
    for (const one of edge) seen.add(one);
    far++;
  }
  return far;
}

export interface Trip {
  readonly from: Hopper;
  readonly to: Hopper;
  /** The pass has room for so many stamps: as many as the shortest way has borders. */
  readonly stamps: number;
}
/** The ends of the trips: countries that every child has heard of, with something to tell. */
export const ENDS = [
  'pt',
  'es',
  'fr',
  'nl',
  'de',
  'dk',
  'pl',
  'at',
  'ch',
  'it',
  'gr',
] as const satisfies readonly Hopper[];
/** Trips over so many borders, each to and from somewhere else. */
export function openTrips(random: Random, lengths: readonly number[]): readonly Trip[] {
  const pairs = ENDS.flatMap((from) => ENDS.flatMap((to) => (from === to ? [] : [{ from, to }])));
  const trips: Trip[] = [];
  for (const stamps of lengths) {
    const fresh = shuffle(random, pairs).filter(
      ({ from, to }) => bordersBetween(from, to) === stamps,
    );
    const unused = fresh.find(({ from, to }) =>
      trips.every((one) => one.to !== to && one.from !== from),
    );
    trips.push({ ...(unused ?? fresh[0]!), stamps });
  }
  return trips;
}

/**
 * The country a finger means: the one under it or, if that leads nowhere, a neighbour that is only
 * a finger's width away.
 */
export function hopperAt(from: Hopper, tap: Place): Hopper | null {
  const { country } = spotAt(tap);
  if (isHopper(country)) return country;
  for (const place of around(tap, 60)) {
    const near = spotAt(place).country;
    if (isHopper(near) && areNeighbours(from, near)) return near;
  }
  return null;
}

/** Whose borders are drawn: nobody's, those of the big countries, those in Europe or on a trip. */
export type Lines = 'none' | 'big' | 'europe' | 'trip';
/** China and India have no line round them: where it runs is not agreed on. */
export const LINED: Readonly<Record<Lines, readonly Country[]>> = {
  none: [],
  big: BIG_COUNTRIES.filter((country) => country !== 'cn' && country !== 'in'),
  europe: EUROPEANS,
  trip: HOPPERS,
};
