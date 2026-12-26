import type { MessageKey } from '../../core/messages';
import { stagesFrom } from '../../core/level-cards';
import { suitcaseLevels } from './suitcase-cards';
export { suitcaseLevels, TOTAL_STAGES } from './suitcase-cards';
import { pick, type Random, shuffle } from '../../core/random';
import { type Kind, KINDS, type Thing, thing, type Tint, type TintedKind } from './suitcase-things';

/**
 * Where the trip goes: what is outside the window, and the sticker it leaves on the case. In the
 * order of the levels' numbers, which is not the order they are played in.
 */
export const TRIPS = [
  'cottage',
  'beach',
  'forest',
  'snow',
  'castle',
  'island',
  'city',
  'world',
  'moon',
  'rainbow',
  'train',
  'harbour',
  'jungle',
  'volcano',
  'desert',
  'reef',
  'clouds',
  'stars',
  'mill',
  'circus',
] as const;
export type TripId = (typeof TRIPS)[number];

/** Look-alikes on a shelf: so many kinds, each in all of these colours. */
interface Twins {
  readonly kinds: readonly TintedKind[];
  readonly tints: readonly Tint[];
  /** How many of the kinds lie on the shelf. */
  readonly pick: number;
}

/**
 * Which way round a list goes back in: first thing first, last thing first (the way home), or
 * either, which an arrow shows only once everything has been sneezed out.
 */
export type Way = 'there' | 'back' | 'either';

export interface SuitcaseStage {
  readonly stage: number;
  readonly trip: TripId;
  readonly group: MessageKey;
  /** Things in the case on the first and on the last turn. */
  readonly from: number;
  readonly to: number;
  /** How many things longer the list gets with every turn. */
  readonly step: 1 | 2;
  /** Things on the shelf, packed ones included. */
  readonly shelf: number;
  /** Single things the shelf is filled from. */
  readonly pool: readonly Kind[];
  readonly twins: Twins | null;
  /** The child picks every other new thing; otherwise the dragon picks them all. */
  readonly youChoose: boolean;
  /** The sneeze blows everything to a new place, so where it lay is no help. */
  readonly shuffled: boolean;
  readonly way: Way;
  /** From the second turn on the dragon first takes one thing off the list again. */
  readonly staysHome: boolean;
  /** Every turn starts with an empty case and a whole new list: nothing was said before. */
  readonly fresh: boolean;
  /**
   * The child packs everything that was not on the list, in any order: so many other things lie
   * on the shelf, turn by turn. Null where the list itself goes back in.
   */
  readonly others: readonly number[] | null;
  /**
   * Before the sneeze two things of the list change places in it, so many places apart, turn by
   * turn. Null where the list stays as it was packed.
   */
  readonly swaps: readonly number[] | null;
  /**
   * No last turn: the list grows until three turns were not by heart. The longest list by heart
   * that earns two and three stars.
   */
  readonly endless: { readonly two: number; readonly three: number } | null;
  readonly masteryStars: 2 | 3;
  /** What the level's card shows in the hub. */
  readonly example: string;
}

/** A trip as written down here: rules it does not mention are the plain ones. */
type Rules = 'step' | 'way' | 'staysHome' | 'fresh' | 'others' | 'swaps' | 'endless';
type Trip = Omit<SuitcaseStage, 'stage' | 'group' | 'example' | Rules> &
  Partial<Pick<SuitcaseStage, Rules>>;

const stages: readonly Trip[] = [
  {
    trip: 'cottage',
    from: 1,
    to: 4,
    shelf: 6,
    pool: ['teddy', 'book', 'toothbrush', 'apple', 'socks', 'gift', 'clock', 'duck'],
    twins: null,
    youChoose: false,
    shuffled: false,
    masteryStars: 2,
  },
  {
    trip: 'beach',
    from: 2,
    to: 5,
    shelf: 8,
    pool: ['sunhat', 'sunglasses', 'bucket', 'ring', 'ball', 'shirt', 'banana', 'camera', 'duck'],
    twins: null,
    youChoose: true,
    shuffled: false,
    masteryStars: 2,
  },
  {
    trip: 'forest',
    from: 2,
    to: 6,
    shelf: 9,
    pool: [
      'torch',
      'sleepingbag',
      'compass',
      'boots',
      'map',
      'flask',
      'teddy',
      'guitar',
      'apple',
      'socks',
    ],
    twins: null,
    youChoose: true,
    shuffled: true,
    masteryStars: 2,
  },
  {
    trip: 'snow',
    from: 2,
    to: 5,
    shelf: 8,
    pool: ['sled', 'flask'],
    twins: {
      kinds: ['scarf', 'mittens', 'hat', 'boots', 'socks'],
      tints: ['red', 'blue'],
      pick: 3,
    },
    youChoose: true,
    shuffled: true,
    masteryStars: 2,
  },
  {
    trip: 'castle',
    from: 3,
    to: 6,
    shelf: 9,
    pool: ['crown'],
    twins: {
      kinds: ['shirt', 'book', 'ball', 'umbrella', 'gift'],
      tints: ['red', 'blue', 'yellow', 'green'],
      pick: 2,
    },
    youChoose: true,
    shuffled: true,
    masteryStars: 2,
  },
  {
    trip: 'island',
    from: 2,
    to: 4,
    shelf: 6,
    pool: ['ring', 'ball', 'bucket', 'camera', 'banana', 'sunglasses', 'duck', 'key'],
    twins: null,
    youChoose: true,
    shuffled: false,
    way: 'back',
    masteryStars: 2,
  },
  {
    trip: 'city',
    from: 2,
    to: 5,
    shelf: 8,
    pool: [
      'umbrella',
      'camera',
      'map',
      'key',
      'shirt',
      'book',
      'clock',
      'toothbrush',
      'gift',
      'robot',
    ],
    twins: null,
    youChoose: true,
    shuffled: true,
    way: 'back',
    masteryStars: 2,
  },
  {
    trip: 'world',
    from: 3,
    to: 7,
    shelf: 10,
    pool: [
      'map',
      'compass',
      'camera',
      'sunhat',
      'flask',
      'guitar',
      'sled',
      'banana',
      'umbrella',
      'book',
      'drum',
      'key',
      'shirt',
      'telescope',
    ],
    twins: null,
    youChoose: true,
    shuffled: true,
    masteryStars: 2,
  },
  {
    trip: 'moon',
    from: 4,
    to: 8,
    shelf: 12,
    pool: ['rocket', 'robot', 'telescope', 'torch', 'compass', 'flask', 'clock', 'drum', 'teddy'],
    twins: {
      kinds: ['boots', 'mittens', 'book', 'socks', 'ball'],
      tints: ['red', 'blue'],
      pick: 2,
    },
    youChoose: true,
    shuffled: true,
    masteryStars: 3,
  },
  {
    trip: 'rainbow',
    from: 3,
    to: 12,
    shelf: 12,
    pool: KINDS,
    twins: null,
    youChoose: true,
    shuffled: true,
    endless: { two: 6, three: 8 },
    masteryStars: 3,
  },
  {
    trip: 'train',
    from: 2,
    to: 8,
    step: 2,
    shelf: 10,
    pool: [
      'clock',
      'book',
      'teddy',
      'sleepingbag',
      'toothbrush',
      'flask',
      'map',
      'camera',
      'apple',
      'torch',
      'guitar',
      'key',
    ],
    twins: null,
    youChoose: true,
    shuffled: true,
    masteryStars: 2,
  },
  {
    trip: 'harbour',
    from: 3,
    to: 7,
    shelf: 10,
    pool: [
      'ring',
      'compass',
      'telescope',
      'bucket',
      'map',
      'flask',
      'camera',
      'umbrella',
      'duck',
      'ball',
      'key',
      'sunglasses',
    ],
    twins: null,
    youChoose: true,
    shuffled: true,
    way: 'either',
    masteryStars: 2,
  },
  {
    trip: 'jungle',
    from: 4,
    to: 7,
    shelf: 10,
    pool: [
      'banana',
      'compass',
      'boots',
      'torch',
      'map',
      'camera',
      'flask',
      'drum',
      'telescope',
      'sunhat',
      'guitar',
      'duck',
    ],
    twins: null,
    youChoose: true,
    shuffled: true,
    staysHome: true,
    masteryStars: 2,
  },
  {
    trip: 'volcano',
    from: 3,
    to: 7,
    shelf: 10,
    pool: ['torch', 'compass', 'flask', 'camera'],
    twins: {
      kinds: ['boots', 'hat', 'shirt', 'socks', 'gift'],
      tints: ['red', 'blue', 'yellow', 'green'],
      pick: 2,
    },
    youChoose: true,
    shuffled: true,
    way: 'back',
    masteryStars: 2,
  },
  {
    trip: 'desert',
    from: 3,
    to: 6,
    shelf: 9,
    pool: [
      'sunhat',
      'sunglasses',
      'flask',
      'compass',
      'camera',
      'map',
      'banana',
      'umbrella',
      'telescope',
      'key',
      'drum',
    ],
    twins: null,
    youChoose: false,
    shuffled: true,
    fresh: true,
    masteryStars: 2,
  },
  {
    trip: 'reef',
    from: 3,
    to: 9,
    step: 2,
    shelf: 12,
    pool: [
      'ring',
      'bucket',
      'sunglasses',
      'camera',
      'duck',
      'key',
      'telescope',
      'crown',
      'banana',
      'torch',
    ],
    twins: {
      kinds: ['ball', 'book', 'shirt', 'umbrella', 'mittens'],
      tints: ['blue', 'yellow'],
      pick: 2,
    },
    youChoose: true,
    shuffled: true,
    way: 'either',
    masteryStars: 2,
  },
  {
    trip: 'clouds',
    from: 4,
    to: 7,
    shelf: 12,
    pool: ['crown', 'wand', 'teddy', 'key', 'clock', 'rocket'],
    twins: {
      kinds: ['scarf', 'hat', 'mittens', 'gift', 'book'],
      tints: ['red', 'blue', 'yellow', 'green'],
      pick: 2,
    },
    youChoose: false,
    shuffled: true,
    fresh: true,
    masteryStars: 2,
  },
  {
    trip: 'stars',
    from: 3,
    to: 12,
    shelf: 12,
    pool: KINDS,
    twins: null,
    youChoose: false,
    shuffled: true,
    way: 'either',
    fresh: true,
    // Heard once and either way round, six things are as good as eight said again every turn.
    endless: { two: 5, three: 6 },
    masteryStars: 3,
  },
  {
    trip: 'mill',
    from: 3,
    to: 6,
    shelf: 10,
    pool: [
      'apple',
      'boots',
      'umbrella',
      'sunhat',
      'bucket',
      'flask',
      'camera',
      'book',
      'duck',
      'teddy',
      'guitar',
      'ball',
      'key',
    ],
    twins: null,
    youChoose: false,
    shuffled: true,
    fresh: true,
    others: [2, 3, 3, 4],
    masteryStars: 2,
  },
  {
    trip: 'circus',
    from: 3,
    to: 6,
    shelf: 9,
    pool: [
      'ball',
      'drum',
      'crown',
      'wand',
      'hat',
      'duck',
      'robot',
      'guitar',
      'umbrella',
      'camera',
      'banana',
      'sunglasses',
      'teddy',
    ],
    twins: null,
    youChoose: true,
    shuffled: true,
    // Neighbours first; then the two are further apart, with things between them.
    swaps: [1, 1, 2, 3],
    masteryStars: 2,
  },
];

export const suitcaseStages = stagesFrom<SuitcaseStage>(
  suitcaseLevels,
  stages.map((one, index) => ({
    stage: index + 1,
    step: 1,
    way: 'there',
    staysHome: false,
    fresh: false,
    others: null,
    swaps: null,
    endless: null,
    ...one,
  })),
);

export function suitcaseStage(id: string | null | undefined): SuitcaseStage | undefined {
  return suitcaseStages.find((stage) => `suitcase-${stage.stage}` === id);
}

// ---- The shelf -----------------------------------------------------------------------------------

/** What lies on the shelf for one trip, shelf place by shelf place. */
export function fillShelf(stage: SuitcaseStage, random: Random = Math.random): Thing[] {
  const twins = stage.twins
    ? shuffle(random, stage.twins.kinds)
        .slice(0, stage.twins.pick)
        .flatMap((kind) => stage.twins!.tints.map((tint) => thing(kind, tint)))
    : [];
  const singles = shuffle(random, stage.pool)
    .slice(0, stage.shelf - twins.length)
    .map((kind) => thing(kind));
  return shuffle(random, [...twins, ...singles]);
}

/** Which turn of the trip it is when the list gets `length` long, from 0. */
export function turnOf(stage: SuitcaseStage, length: number): number {
  return Math.round((length - stage.from) / stage.step);
}

/** How many things are on the shelf in the turn whose list gets `length` long, packed ones too. */
export function thingsOut(stage: SuitcaseStage, length: number): number {
  return stage.others ? length + stage.others[turnOf(stage, length)] : stage.shelf;
}

/** Shelf places for `more` things that come to the ones already standing there. */
export function freePlaces(
  stage: SuitcaseStage,
  taken: readonly number[],
  more: number,
  random: Random = Math.random,
): number[] {
  const free = Array.from({ length: stage.shelf }, (_, place) => place).filter(
    (place) => !taken.includes(place),
  );
  // A full shelf keeps its order; one with gaps has them anywhere.
  return more === free.length ? free : shuffle(random, free).slice(0, more);
}

/**
 * New shelf places for all the things, on a shelf with room for `room`: nobody stays where they
 * were.
 */
export function newPlaces(
  places: readonly number[],
  random: Random = Math.random,
  room = places.length,
): number[] {
  // Moving everybody on by at least one along a shuffled ring leaves nobody where they were.
  const ring = shuffle(
    random,
    Array.from({ length: room }, (_, place) => place),
  );
  return places.map((place) => ring[(ring.indexOf(place) + 1) % room]);
}

/** Whether the dragon picks the thing that makes the list `length` long. */
export function dragonPicks(stage: SuitcaseStage, length: number): boolean {
  if (!stage.youChoose || length < stage.from) return true;
  // The dragon fills the case at the start of a trip, up to the child's first pick; then turns.
  return (length - stage.from) % 2 === 1;
}

// ---- Packing in order ----------------------------------------------------------------------------

/** The list in the order it goes back into the case. */
export function packOrder(list: readonly string[], backwards: boolean): string[] {
  return backwards ? [...list].reverse() : [...list];
}

export function turnCount(stage: SuitcaseStage): number {
  return turnOf(stage, stage.to) + 1;
}

/**
 * The two places of the list that change over this turn, the earlier one first. Not the two
 * things that did so `last`: that would only undo it.
 */
export function swapPlaces(
  stage: SuitcaseStage,
  list: readonly string[],
  last: readonly string[],
  random: Random = Math.random,
): readonly [number, number] {
  const apart = stage.swaps![turnOf(stage, list.length)];
  const pairs = Array.from(
    { length: list.length - apart },
    (_, from) => [from, from + apart] as const,
  );
  return pick(
    random,
    pairs.filter((pair) => !pair.every((place) => last.includes(list[place]))),
  );
}

/** The list with the things on these two places changed over. */
export function swapped(
  list: readonly string[],
  [one, other]: readonly [number, number],
): string[] {
  return list.map((id, place) => (place === one ? list[other] : place === other ? list[one] : id));
}

/**
 * How long the list is on the turn after this one. A never-ending trip with a new list every
 * turn asks for the same length again after a miss: nothing of the old list helps with a longer one.
 */
export function nextLength(stage: SuitcaseStage, length: number, byHeart: boolean): number {
  if (stage.endless && stage.fresh && !byHeart) return length;
  return Math.min(stage.to, length + stage.step);
}

/**
 * Whether this turn's list goes back in last thing first. Where it can be either, it is a coin
 * toss, but never the same way three times running, so every trip has both.
 */
export function goesBack(
  stage: SuitcaseStage,
  earlier: readonly boolean[],
  random: Random = Math.random,
): boolean {
  if (stage.way !== 'either') return stage.way === 'back';
  const last = earlier.at(-1);
  if (last !== undefined && earlier.at(-2) === last) return !last;
  return random() < 0.5;
}

// ---- Timer, points and stars ---------------------------------------------------------------------

/** Seconds before the balloon outside has drifted by: a little to think, then some per thing. */
export const SUITCASE_PACES = [
  { id: 'off', label: 'paceOff', base: 0, each: 0 },
  { id: 'relaxed', label: 'paceRelaxed', base: 10, each: 5 },
  { id: 'normal', label: 'paceNormal', base: 6, each: 3.5 },
  { id: 'fast', label: 'paceFast', base: 4, each: 2.2 },
] as const;
export type SuitcasePace = (typeof SUITCASE_PACES)[number]['id'];

export function packSeconds(pace: SuitcasePace, length: number): number {
  const { base, each } = SUITCASE_PACES.find((item) => item.id === pace) ?? SUITCASE_PACES[0];
  return Math.round(base + each * length);
}

export function parseSuitcasePace(value: unknown): SuitcasePace {
  return SUITCASE_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}

/** Three turns by heart in a row: the case turns golden and points double until a slip. */
export const GOLDEN_STREAK = 3;
/** Turns not by heart that end the never-ending suitcase. */
export const TICKETS = 3;

export interface PackedTurn {
  readonly length: number;
  /** Packed without a slip and without looking again. */
  readonly byHeart: boolean;
  readonly inTime: boolean;
  readonly golden: boolean;
  readonly finale: boolean;
}

export const POINTS = { thing: 5, inTime: 15 } as const;

/** Points for a packed case: by heart, golden and last turns each double it, the timer adds. */
export function turnPoints(turn: PackedTurn): number {
  return (
    turn.length *
      POINTS.thing *
      (turn.byHeart ? 2 : 1) *
      (turn.golden ? 2 : 1) *
      (turn.finale ? 2 : 1) +
    (turn.inTime ? POINTS.inTime : 0)
  );
}

/**
 * Three stars when all but one turn went by heart, two for half of them. The never-ending
 * suitcase counts the longest list packed by heart instead.
 */
export function tripStars(
  stage: SuitcaseStage,
  byHeart: number,
  longestByHeart: number,
): 1 | 2 | 3 {
  if (stage.endless) {
    const { two, three } = stage.endless;
    return longestByHeart >= three ? 3 : longestByHeart >= two ? 2 : 1;
  }
  const turns = turnCount(stage);
  return byHeart >= turns - 1 ? 3 : byHeart * 2 >= turns ? 2 : 1;
}

/**
 * The lists a round is judged by in the play history: whether each went by heart. The
 * never-ending suitcase always stops at three misses, so lists longer than three stars ask for
 * do not count: a child who gets that far has nothing to practise.
 */
export function judgedTurns(stage: SuitcaseStage, turns: readonly boolean[]): readonly boolean[] {
  const { endless } = stage;
  if (!endless) return turns;
  let length = stage.from;
  return turns.filter((byHeart) => {
    const counts = length <= endless.three;
    length = nextLength(stage, length, byHeart);
    return counts;
  });
}

export function isMastered(stage: SuitcaseStage, stars: number): boolean {
  return stars >= stage.masteryStars;
}
