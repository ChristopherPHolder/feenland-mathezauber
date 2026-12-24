import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';
import { BOOK_SHAPES, BookShape } from './firework-shapes';

// The levels as the menu knows them. This file is part of the start download, so nothing that
// makes puzzles belongs here.

/** A seeded or real source of numbers in [0, 1). */
export type Random = () => number;

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** One glowing spark. `burst` is 0 (left or only) or 1 (right); `group` picks its outline. */
export interface Spark extends Point {
  readonly burst: 0 | 1;
  readonly group: number;
}

export type PatternKind =
  | 'dice'
  | 'small'
  | 'five'
  | 'tenFrame'
  | 'makeTen'
  | 'twoDice'
  | 'tenAnd'
  | 'double'
  | 'nearMore'
  | 'nearLess'
  | 'twenty';

/** Nudges every spark a little, keeping the structure easy to read. */
export function jitter(sparks: readonly Spark[], random: Random, amount: number): Spark[] {
  return sparks.map((s) => ({
    ...s,
    x: s.x + (random() * 2 - 1) * amount,
    y: s.y + (random() * 2 - 1) * amount,
  }));
}

// ---------------------------------------------------------------------------------------------
// Levels
// ---------------------------------------------------------------------------------------------

export interface FireworkLevel {
  readonly level: number;
  /** The topic on the games hub. */
  readonly group: MessageKey;
  /** The pattern kinds the level mixes. */
  readonly kinds: readonly PatternKind[];
  /** The numbers on the spark pad. */
  readonly pad: readonly [number, number];
  /** Jitter sparks a little once the structure is familiar. */
  readonly jitter: boolean;
  /**
   * How far the level's look starts from the pace's base towards its floor, from 0 to 1. It grows
   * level by level, so the quick look gets quicker and counting one by one stops paying.
   */
  readonly look: number;
  /** Stars needed to master the level. */
  readonly mastery: 2 | 3;
  /** The hub card's example. */
  readonly example: string;
  /** The firework shape this level adds to the book. */
  readonly shape: BookShape;
}

export const fireworkLevels: readonly FireworkLevel[] = [
  {
    level: 1,
    group: 'fireworksFirstSparks',
    kinds: ['dice'],
    pad: [1, 10],
    jitter: false,
    look: 0,
    mastery: 2,
    example: '⚄ → 5',
    shape: BOOK_SHAPES[0],
  },
  {
    level: 2,
    group: 'fireworksFirstSparks',
    kinds: ['small'],
    pad: [1, 10],
    jitter: false,
    look: 0.1,
    mastery: 2,
    example: '∴ → 3',
    shape: BOOK_SHAPES[1],
  },
  {
    level: 3,
    group: 'fireworksFives',
    kinds: ['five'],
    pad: [1, 10],
    jitter: true,
    look: 0.2,
    mastery: 2,
    example: '5 + 3 = 8',
    shape: BOOK_SHAPES[2],
  },
  {
    level: 4,
    group: 'fireworksFives',
    kinds: ['tenFrame'],
    pad: [1, 10],
    jitter: true,
    look: 0.3,
    mastery: 2,
    example: '5 + 2 = 7',
    shape: BOOK_SHAPES[3],
  },
  {
    level: 5,
    group: 'fireworksFives',
    kinds: ['makeTen'],
    pad: [0, 9],
    jitter: true,
    look: 0.3,
    mastery: 2,
    example: '8 + □ = 10',
    shape: BOOK_SHAPES[4],
  },
  {
    level: 6,
    group: 'fireworksTwoBursts',
    kinds: ['twoDice'],
    pad: [1, 20],
    jitter: true,
    look: 0.35,
    mastery: 2,
    example: '⚃ + ⚂ = 7',
    shape: BOOK_SHAPES[5],
  },
  {
    level: 7,
    group: 'fireworksTwoBursts',
    kinds: ['tenAnd'],
    pad: [1, 20],
    jitter: true,
    look: 0.45,
    mastery: 2,
    example: '10 + 4 = 14',
    shape: BOOK_SHAPES[6],
  },
  {
    level: 8,
    group: 'fireworksDoubles',
    kinds: ['double'],
    pad: [1, 20],
    jitter: true,
    look: 0.5,
    mastery: 2,
    example: '6 + 6 = 12',
    shape: BOOK_SHAPES[7],
  },
  {
    level: 9,
    group: 'fireworksDoubles',
    kinds: ['nearMore'],
    pad: [1, 20],
    jitter: true,
    look: 0.55,
    mastery: 2,
    example: '6 + 7 = 13',
    shape: BOOK_SHAPES[8],
  },
  {
    level: 10,
    group: 'fireworksDoubles',
    kinds: ['double', 'nearMore', 'nearLess'],
    pad: [1, 20],
    jitter: true,
    look: 0.65,
    mastery: 2,
    example: '7 + 6 = 13',
    shape: BOOK_SHAPES[9],
  },
  {
    level: 11,
    group: 'fireworksGrandShow',
    kinds: ['twenty'],
    pad: [1, 20],
    jitter: true,
    look: 0.7,
    mastery: 2,
    example: '10 + 7 = 17',
    shape: BOOK_SHAPES[10],
  },
  {
    level: 12,
    group: 'fireworksGrandShow',
    kinds: [
      'dice',
      'five',
      'tenFrame',
      'twoDice',
      'tenAnd',
      'double',
      'nearMore',
      'nearLess',
      'twenty',
    ],
    pad: [1, 20],
    jitter: true,
    look: 0.8,
    mastery: 3,
    example: '1 … 20',
    shape: BOOK_SHAPES[11],
  },
];

export const fireworkCatalogLevels: readonly Level[] = fireworkLevels.map((level) => ({
  id: `fireworks-${level.level}`,
  example: level.example,
  title: `fireworks${level.level}` as MessageKey,
  description: `fireworks${level.level}Help` as MessageKey,
  skills: ['subitizing', ...level.kinds],
  format: 'fireworks',
  group: level.group,
}));

// ---------------------------------------------------------------------------------------------
// Look time
// ---------------------------------------------------------------------------------------------

/**
 * How long a burst holds. Only the look is timed, never the answer. A pace starts at its base on
 * level 1; later levels and runs of first looks bring it down towards its floor (min), so a quick
 * look ends up too short to count the sparks one by one.
 */
export const PACES = [
  { id: 'gentle', label: 'paceGentle', base: 3.0, min: 1.6, max: 4.0, freePeek: true },
  { id: 'glow', label: 'paceGlow', base: 2.0, min: 1.1, max: 2.5, freePeek: false },
  { id: 'pop', label: 'pacePop', base: 1.5, min: 0.8, max: 2.0, freePeek: false },
] as const;

export type FireworkPace = (typeof PACES)[number]['id'];

export function parsePace(value: unknown): FireworkPace {
  return PACES.find((pace) => pace.id === value)?.id ?? 'gentle';
}
