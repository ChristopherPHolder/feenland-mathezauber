import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';
import { type Random, shuffle } from '../../core/random';
import { type Kind, KINDS, type Thing, thing, type Tint, type TintedKind } from './suitcase-things';

/** Where the trip goes: what is outside the window, and the sticker it leaves on the case. */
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
] as const;
export type TripId = (typeof TRIPS)[number];

/** Look-alikes on a shelf: so many kinds, each in all of these colours. */
interface Twins {
  readonly kinds: readonly TintedKind[];
  readonly tints: readonly Tint[];
  /** How many of the kinds lie on the shelf. */
  readonly pick: number;
}

export interface SuitcaseStage {
  readonly stage: number;
  readonly trip: TripId;
  readonly group: MessageKey;
  /** Things in the case on the first and on the last turn; every turn adds one. */
  readonly from: number;
  readonly to: number;
  /** Things on the shelf, packed ones included. */
  readonly shelf: number;
  /** Single things the shelf is filled from. */
  readonly pool: readonly Kind[];
  readonly twins: Twins | null;
  /** The child picks every other new thing; otherwise the dragon picks them all. */
  readonly youChoose: boolean;
  /** The sneeze blows everything to a new place, so where it lay is no help. */
  readonly shuffled: boolean;
  /** The last thing goes back in first. */
  readonly backwards: boolean;
  /** No last turn: the list grows until three turns were not by heart. */
  readonly endless: boolean;
  readonly masteryStars: 2 | 3;
  /** What the level's card shows in the hub. */
  readonly example: string;
}

const stages: readonly Omit<SuitcaseStage, 'stage'>[] = [
  {
    trip: 'cottage',
    group: 'suitcaseFirst',
    from: 1,
    to: 4,
    shelf: 6,
    pool: ['teddy', 'book', 'toothbrush', 'apple', 'socks', 'gift', 'clock', 'duck'],
    twins: null,
    youChoose: false,
    shuffled: false,
    backwards: false,
    endless: false,
    masteryStars: 2,
    example: '1 → 4',
  },
  {
    trip: 'beach',
    group: 'suitcaseFirst',
    from: 2,
    to: 5,
    shelf: 8,
    pool: ['sunhat', 'sunglasses', 'bucket', 'ring', 'ball', 'shirt', 'banana', 'camera', 'duck'],
    twins: null,
    youChoose: true,
    shuffled: false,
    backwards: false,
    endless: false,
    masteryStars: 2,
    example: '2 → 5',
  },
  {
    trip: 'forest',
    group: 'suitcaseFirst',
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
    backwards: false,
    endless: false,
    masteryStars: 2,
    example: '2 → 6',
  },
  {
    trip: 'snow',
    group: 'suitcaseTwins',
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
    backwards: false,
    endless: false,
    masteryStars: 2,
    example: '2 → 5',
  },
  {
    trip: 'castle',
    group: 'suitcaseTwins',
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
    backwards: false,
    endless: false,
    masteryStars: 2,
    example: '3 → 6',
  },
  {
    trip: 'island',
    group: 'suitcaseBack',
    from: 2,
    to: 4,
    shelf: 6,
    pool: ['ring', 'ball', 'bucket', 'camera', 'banana', 'sunglasses', 'duck', 'key'],
    twins: null,
    youChoose: true,
    shuffled: false,
    backwards: true,
    endless: false,
    masteryStars: 2,
    example: '4 → 1',
  },
  {
    trip: 'city',
    group: 'suitcaseBack',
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
    backwards: true,
    endless: false,
    masteryStars: 2,
    example: '5 → 1',
  },
  {
    trip: 'world',
    group: 'suitcaseLong',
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
    backwards: false,
    endless: false,
    masteryStars: 2,
    example: '3 → 7',
  },
  {
    trip: 'moon',
    group: 'suitcaseLong',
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
    backwards: false,
    endless: false,
    masteryStars: 3,
    example: '4 → 8',
  },
  {
    trip: 'rainbow',
    group: 'suitcaseLong',
    from: 3,
    to: 12,
    shelf: 12,
    pool: KINDS,
    twins: null,
    youChoose: true,
    shuffled: true,
    backwards: false,
    endless: true,
    masteryStars: 3,
    example: '3 → …',
  },
];

export const suitcaseStages: readonly SuitcaseStage[] = stages.map((one, index) => ({
  stage: index + 1,
  ...one,
}));
export const TOTAL_STAGES = suitcaseStages.length;

export const suitcaseLevels: readonly Level[] = suitcaseStages.map((stage) => ({
  id: `suitcase-${stage.stage}`,
  title: `suitcase${stage.stage}` as MessageKey,
  description: `suitcase${stage.stage}Help` as MessageKey,
  skills: ['memory', stage.backwards ? 'memory-backwards' : 'memory-order'],
  format: 'suitcase',
  group: stage.group,
  example: stage.example,
}));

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

/** Shelf places for as many things, every thing somewhere new where that is possible. */
export function newPlaces(places: readonly number[], random: Random = Math.random): number[] {
  // Moving everybody on by at least one along a shuffled ring leaves nobody where they were.
  const ring = shuffle(
    random,
    places.map((_, index) => index),
  );
  const next = [...places];
  ring.forEach((from, index) => {
    next[from] = places[ring[(index + 1) % ring.length]];
  });
  return next;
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
  return stage.to - stage.from + 1;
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

/** The longest list by heart that earns two and three stars on the never-ending suitcase. */
export const ENDLESS_STARS = { two: 6, three: 8 } as const;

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
    return longestByHeart >= ENDLESS_STARS.three ? 3 : longestByHeart >= ENDLESS_STARS.two ? 2 : 1;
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
  return stage.endless ? turns.slice(0, ENDLESS_STARS.three - stage.from + 1) : turns;
}

export function isMastered(stage: SuitcaseStage, stars: number): boolean {
  return stars >= stage.masteryStars;
}
