/**
 * Dragon trips: a dragon flies to one of the islands of the games map and comes back with a
 * postcard and a snow globe. Every new level star brings it one leg further; time plays no part.
 * A place is the id of a game (its chapter), so a new game is a new place without any work here.
 */

export interface Trip {
  readonly dragon: string;
  readonly place: string;
  readonly legs: number;
  readonly needed: number;
}

export interface Postcard {
  readonly place: string;
  /** Who was there; one dragon flies there again and the card is from the last visit. */
  readonly dragon: string;
}

export interface Trips {
  readonly version: 1;
  readonly out: Trip | null;
  /** Legs won while nobody was out: a tail wind for the next trip. */
  readonly wind: number;
  readonly flown: number;
  /** One card per place, the newest first. */
  readonly cards: readonly Postcard[];
  /** The place inside the snow globe in the valley. */
  readonly globe: string | null;
}

export const FIRST_TRIP = 3;
export const LONGEST_TRIP = 7;
export const MAX_WIND = 3;
export const OFFERS = 3;

export const freshTrips: Trips = {
  version: 1,
  out: null,
  wind: 0,
  flown: 0,
  cards: [],
  globe: null,
};

/** How many new stars the next trip takes: the first is short, later ones a little longer. */
export const tripLength = ({ flown }: Trips) =>
  Math.min(LONGEST_TRIP, FIRST_TRIP + Math.ceil(flown / 2));

/** A steady number for a text (FNV-1a), so an order looks mixed and never changes by itself. */
function scramble(text: string): number {
  let hash = 0x811c9dc5;
  for (const letter of text) hash = Math.imul(hash ^ letter.codePointAt(0)!, 0x01000193);
  return hash >>> 0;
}

/**
 * The places to choose from: ones without a postcard first, and the same ones until a trip is
 * over, so looking again never changes them.
 */
export function offers(trips: Trips, places: readonly string[]): readonly string[] {
  const seen = new Set(trips.cards.map(({ place }) => place));
  const order = (place: string) => scramble(`${trips.flown} ${place}`);
  return [...places]
    .sort((a, b) => Number(seen.has(a)) - Number(seen.has(b)) || order(a) - order(b))
    .slice(0, OFFERS);
}

export function send(trips: Trips, dragon: string, place: string): Trips {
  if (trips.out) return trips;
  const needed = tripLength(trips);
  // The wind never flies the whole way: there is always a level to play for.
  const legs = Math.min(trips.wind, needed - 1);
  return { ...trips, wind: 0, out: { dragon, place, legs, needed } };
}

/** New level stars: legs for the dragon on its way, wind for the next one when it is there. */
export function travel(trips: Trips, stars: number): Trips {
  const legs = Math.max(0, Math.floor(stars));
  if (!legs) return trips;
  const { out } = trips;
  const flown = out ? Math.min(legs, out.needed - out.legs) : 0;
  return {
    ...trips,
    out: out && { ...out, legs: out.legs + flown },
    wind: Math.min(MAX_WIND, trips.wind + legs - flown),
  };
}

export const isBack = ({ out }: Trips) => !!out && out.legs >= out.needed;

/** The child opens the postcard: it goes into the album, and its place into the snow globe. */
export function openCard(trips: Trips): Trips {
  const { out } = trips;
  if (!out || !isBack(trips)) return trips;
  const { place, dragon } = out;
  return {
    ...trips,
    out: null,
    flown: trips.flown + 1,
    cards: [{ place, dragon }, ...trips.cards.filter((card) => card.place !== place)],
    globe: place,
  };
}

export function showInGlobe(trips: Trips, place: string): Trips {
  return trips.cards.some((card) => card.place === place) ? { ...trips, globe: place } : trips;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isId = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length < 80;
const count = (value: unknown, most: number) =>
  typeof value === 'number' && Number.isInteger(value) ? Math.min(most, Math.max(0, value)) : 0;

/** Reads a save. Whatever is damaged is left out; the rest stays. */
export function parseTrips(raw: unknown): Trips {
  if (!isRecord(raw) || raw['version'] !== 1) return freshTrips;
  const cards = (Array.isArray(raw['cards']) ? raw['cards'] : [])
    .filter(
      (card): card is Postcard => isRecord(card) && isId(card['place']) && isId(card['dragon']),
    )
    .map(({ place, dragon }) => ({ place, dragon }));
  const unique = [...new Map(cards.reverse().map((card) => [card.place, card])).values()];
  const out = raw['out'];
  const needed = isRecord(out) ? count(out['needed'], LONGEST_TRIP) : 0;
  return {
    version: 1,
    out:
      isRecord(out) && needed && isId(out['dragon']) && isId(out['place'])
        ? { dragon: out['dragon'], place: out['place'], legs: count(out['legs'], needed), needed }
        : null,
    wind: count(raw['wind'], MAX_WIND),
    flown: count(raw['flown'], 1e6),
    cards: [...unique].reverse(),
    globe: unique.some((card) => card.place === raw['globe']) ? (raw['globe'] as string) : null,
  };
}
