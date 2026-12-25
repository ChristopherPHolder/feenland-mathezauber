import {
  CreatureId,
  isThing,
  LandId,
  landOf,
  LANDS,
  PATCHES,
  priceOf,
  ThingId,
  thingLand,
} from './lands';

/**
 * The Dragon Valley's rules. Every new level star is one star seed; seeds buy things to plant;
 * once a land holds everything a creature likes, it comes to live there. Nothing is ever lost: a
 * planted thing moves or goes back into the box for free, and a friend stays for good.
 * Pure state and rules, so the store, the page and the tests share them.
 */

/** A friend who has moved in: the creature, or its golden twin. */
export type FriendId = CreatureId | `${CreatureId}-gold`;

/** What stands on each patch of a land, by patch number. */
export type Patches = readonly (ThingId | null)[];

export interface Valley {
  readonly version: 1;
  /** False until the first seeds arrive: the next star or visit brings the gift. */
  readonly started: boolean;
  readonly seeds: number;
  readonly lands: Readonly<Partial<Record<LandId, Patches>>>;
  /** Things put away, ready to be planted again. */
  readonly box: Readonly<Partial<Record<ThingId, number>>>;
  /** Who lives in the valley, in the order they came. */
  readonly friends: readonly FriendId[];
}

/** Everybody starts with enough seeds for the first friend. */
export const START_GIFT = 5;
/** Stars earned before the valley opened are worth a few seeds more. */
export const MAX_EARLIER = 15;

export const freshValley: Valley = {
  version: 1,
  started: false,
  seeds: 0,
  lands: {},
  box: {},
  friends: [],
};

/** The first visit or star: a gift, a little bigger for a child who already has stars. */
export function startValley(valley: Valley, earlierStars: number): Valley {
  if (valley.started) return valley;
  const seeds = valley.seeds + START_GIFT + Math.min(MAX_EARLIER, Math.max(0, earlierStars));
  return { ...valley, started: true, seeds };
}

/** New level stars, one seed each. */
export function earnSeeds(valley: Valley, stars: number, earlierStars: number): Valley {
  const started = startValley(valley, earlierStars);
  return { ...started, seeds: started.seeds + Math.max(0, Math.floor(stars)) };
}

const EMPTY: Patches = Array.from({ length: PATCHES }, () => null);

export const patchesOf = (valley: Valley, land: LandId): Patches => valley.lands[land] ?? EMPTY;

const inBox = (valley: Valley, thing: ThingId) => valley.box[thing] ?? 0;

/** Free from the box, or for seeds. */
export function canPlant(valley: Valley, thing: ThingId): boolean {
  return inBox(valley, thing) > 0 || valley.seeds >= priceOf(thing);
}

const isPatch = (patch: number) => Number.isInteger(patch) && patch >= 0 && patch < PATCHES;

/** The same patches with some of them changed. */
const replaced = (patches: Patches, ...changes: (readonly [number, ThingId | null])[]): Patches =>
  Object.assign([...patches], Object.fromEntries(changes));

function setPatches(valley: Valley, land: LandId, patches: Patches): Valley {
  return { ...valley, lands: { ...valley.lands, [land]: patches } };
}

/** Plants a thing on a free patch, out of the box if one waits there. */
export function plant(valley: Valley, land: LandId, patch: number, thing: ThingId): Valley {
  const patches = patchesOf(valley, land);
  if (!isPatch(patch) || patches[patch] || thingLand(thing) !== land || !canPlant(valley, thing))
    return valley;
  const stored = inBox(valley, thing);
  const paid: Valley = stored
    ? { ...valley, box: { ...valley.box, [thing]: stored - 1 } }
    : { ...valley, seeds: valley.seeds - priceOf(thing) };
  return setPatches(paid, land, replaced(patches, [patch, thing]));
}

/** Puts a planted thing back into the box. */
export function putAway(valley: Valley, land: LandId, patch: number): Valley {
  const patches = patchesOf(valley, land);
  const thing = patches[patch];
  if (!thing) return valley;
  const box = { ...valley.box, [thing]: inBox(valley, thing) + 1 };
  return setPatches({ ...valley, box }, land, replaced(patches, [patch, null]));
}

/** Moves a planted thing to another patch; two things swap places. */
export function movePlant(valley: Valley, land: LandId, from: number, to: number): Valley {
  const patches = patchesOf(valley, land);
  if (from === to || !isPatch(to) || !patches[from]) return valley;
  return setPatches(valley, land, replaced(patches, [from, patches[to]!], [to, patches[from]]));
}

export interface Need {
  readonly thing: ThingId;
  /** This one stands in the land already. */
  readonly met: boolean;
}

/** Who would like to move in, and what is still missing. */
export interface Wish {
  readonly friend: FriendId;
  readonly creature: CreatureId;
  readonly golden: boolean;
  readonly needs: readonly Need[];
  /** Everything stands: the friend is at the edge of the land, waiting to be found. */
  readonly waiting: boolean;
}

/**
 * The friends still to come, the ones nearest to moving in first. A creature's golden twin
 * wishes for two of everything, once the creature itself lives here.
 */
export function wishes(valley: Valley, land: LandId): Wish[] {
  const standing = new Map<string, number>();
  for (const thing of patchesOf(valley, land))
    if (thing) standing.set(thing, (standing.get(thing) ?? 0) + 1);
  const open = landOf(land).creatures.flatMap(({ id, likes }): Wish[] => {
    const creature = id as CreatureId;
    const golden = valley.friends.includes(creature);
    const friend: FriendId = golden ? `${creature}-gold` : creature;
    if (valley.friends.includes(friend)) return [];
    const needs = likes.flatMap((thing) =>
      Array.from({ length: golden ? 2 : 1 }, (_, copy) => ({
        thing: thing as ThingId,
        met: (standing.get(thing) ?? 0) > copy,
      })),
    );
    return [{ friend, creature, golden, needs, waiting: needs.every((need) => need.met) }];
  });
  const missing = ({ needs, golden }: Wish) =>
    needs.reduce((sum, { met, thing }) => sum + (met ? 0 : priceOf(thing)), 0) + (golden ? 100 : 0);
  return open.sort((a, b) => missing(a) - missing(b));
}

/** The child has found a waiting friend: from now on it lives here. */
export function welcome(valley: Valley, land: LandId, friend: FriendId): Valley {
  const wish = wishes(valley, land).find((one) => one.friend === friend);
  return wish?.waiting ? { ...valley, friends: [...valley.friends, friend] } : valley;
}

const FRIENDS = new Set<unknown>(
  LANDS.flatMap((land) => land.creatures.flatMap(({ id }) => [id, `${id}-gold`])),
);
export const isFriend = (id: unknown): id is FriendId => FRIENDS.has(id);
export const creatureOf = (friend: FriendId) => friend.replace(/-gold$/, '') as CreatureId;
export const isGolden = (friend: FriendId) => friend.endsWith('-gold');

/** The friends who live in one land. */
export function friendsIn(valley: Valley, land: LandId): FriendId[] {
  const ids = new Set<string>(landOf(land).creatures.map(({ id }) => id));
  return valley.friends.filter((friend) => ids.has(creatureOf(friend)));
}

const count = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
const entries = (value: unknown) =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : {};

/** Restores a save, dropping anything unknown, so a damaged save never breaks the page. */
export function parseValley(value: unknown): Valley {
  const raw = entries(value);
  if (raw['version'] !== 1) return freshValley;
  const lands: Partial<Record<LandId, Patches>> = {};
  for (const { id } of LANDS) {
    const saved = entries(raw['lands'])[id];
    if (!Array.isArray(saved)) continue;
    lands[id] = EMPTY.map((_, patch) => {
      const thing: unknown = saved[patch];
      return isThing(thing) && thingLand(thing) === id ? thing : null;
    });
  }
  const box: Partial<Record<ThingId, number>> = {};
  for (const [thing, stored] of Object.entries(entries(raw['box'])))
    if (isThing(thing) && count(stored)) box[thing] = count(stored);
  const friends = Array.isArray(raw['friends']) ? raw['friends'].filter(isFriend) : [];
  return {
    version: 1,
    started: raw['started'] === true,
    seeds: count(raw['seeds']),
    lands,
    box,
    friends: [...new Set(friends)],
  };
}
