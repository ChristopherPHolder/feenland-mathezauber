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

/**
 * One glowing spark. `burst` says which burst it belongs to (0 is the left or only one) and with it
 * its spark shape; `group` picks its outline.
 */
export interface Spark extends Point {
  readonly burst: number;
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
  | 'twenty'
  // Since December 2026 a firework may also ask for something of its own (see `ASKS`).
  | 'stars'
  | 'hidden'
  | 'turns'
  | 'out'
  | 'in'
  | 'longer'
  | 'three'
  | 'equal'
  | 'tens';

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

type Row = readonly [
  level: number,
  kinds: readonly PatternKind[],
  look: number,
  example: string,
  low: number,
  high: number,
];

/**
 * The topics and their levels, easiest first. A level's number is its address and stays with it
 * for good; the place in this list is what a child sees.
 */
const GROUPS: readonly (readonly [MessageKey, readonly Row[]])[] = [
  [
    'fireworksFirstSparks',
    [
      [1, ['dice'], 0, '⚄ → 5', 1, 10],
      [2, ['small'], 0.1, '∴ → 3', 1, 10],
      [13, ['stars'], 0.1, '★●★●★ → 3', 1, 10],
    ],
  ],
  [
    'fireworksFives',
    [
      [3, ['five'], 0.2, '5 + 3 = 8', 1, 10],
      [4, ['tenFrame'], 0.3, '5 + 2 = 7', 1, 10],
      [5, ['makeTen'], 0.3, '8 + □ = 10', 0, 9],
      [14, ['hidden'], 0.3, '5 + □ = 7', 1, 10],
    ],
  ],
  [
    'fireworksTwoBursts',
    [
      [6, ['twoDice'], 0.35, '⚃ + ⚂ = 7', 1, 20],
      [7, ['tenAnd'], 0.45, '10 + 4 = 14', 1, 20],
      [15, ['turns'], 0.45, '⚃ … ⚁ → 6', 1, 20],
    ],
  ],
  [
    'fireworksDoubles',
    [
      [8, ['double'], 0.5, '6 + 6 = 12', 1, 20],
      [9, ['nearMore'], 0.55, '6 + 7 = 13', 1, 20],
      [10, ['double', 'nearMore', 'nearLess'], 0.65, '7 + 6 = 13', 1, 20],
    ],
  ],
  [
    'fireworksChange',
    [
      [16, ['out', 'in'], 0.65, '8 − 3 = 5', 1, 20],
      [17, ['longer'], 0.65, '9 − 6 = 3', 1, 10],
    ],
  ],
  [
    'fireworksBig',
    [
      [11, ['twenty'], 0.7, '10 + 7 = 17', 1, 20],
      [18, ['three'], 0.7, '6 + 4 + 3 = 13', 1, 20],
      [19, ['equal'], 0.75, '3 × 4 = 12', 1, 20],
    ],
  ],
  [
    'fireworksGrandShow',
    [
      [20, ['tens'], 0.75, '30 + 4 = 34', 21, 59],
      [
        12,
        [
          'dice',
          'five',
          'tenFrame',
          'twoDice',
          'tenAnd',
          'double',
          'nearMore',
          'nearLess',
          'twenty',
          'three',
          'equal',
        ],
        0.8,
        '1 … 20',
        1,
        20,
      ],
    ],
  ],
];

export const fireworkLevels: readonly FireworkLevel[] = GROUPS.flatMap(([group, rows]) =>
  rows.map(([level, kinds, look, example, low, high]) => ({
    level,
    group,
    kinds,
    pad: [low, high] as const,
    // The first pictures stand still until their shapes are known.
    jitter: level > 2,
    look,
    mastery: level === 12 ? 3 : 2,
    example,
    shape: BOOK_SHAPES[level - 1],
  })),
);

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
