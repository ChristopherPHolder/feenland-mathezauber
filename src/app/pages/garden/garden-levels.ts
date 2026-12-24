import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';
import { type FamilyRule } from './garden-families';

// The levels as the menu knows them. This file is part of the start download, so nothing that
// makes puzzles belongs here.

/** A step to a stone that shares a side. */
export type Way = 'right' | 'left' | 'down' | 'up';

// ---- Cut-out shapes ----------------------------------------------------------------------------

export type Offsets = readonly (readonly [row: number, col: number])[];

/** The named cut-outs, each in one orientation; a level may turn and flip them. */
export const SHAPES = {
  row3: [
    [0, 0],
    [0, 1],
    [0, 2],
  ],
  row4: [
    [0, 0],
    [0, 1],
    [0, 2],
    [0, 3],
  ],
  row5: [
    [0, 0],
    [0, 1],
    [0, 2],
    [0, 3],
    [0, 4],
  ],
  col3: [
    [0, 0],
    [1, 0],
    [2, 0],
  ],
  col4: [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
  ],
  corner: [
    [0, 0],
    [0, 1],
    [1, 0],
  ],
  square: [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ],
  cross: [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, 2],
    [2, 1],
  ],
  ell: [
    [0, 0],
    [1, 0],
    [2, 0],
    [2, 1],
  ],
  tee: [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 1],
  ],
  zed: [
    [0, 0],
    [0, 1],
    [1, 1],
    [1, 2],
  ],
  stairs: [
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
    [2, 2],
  ],
  cup: [
    [0, 0],
    [0, 2],
    [1, 0],
    [1, 1],
    [1, 2],
  ],
  slant3: [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  slant4: [
    [0, 0],
    [1, 1],
    [2, 2],
    [3, 3],
  ],
  zigzag: [
    [0, 1],
    [1, 0],
    [1, 2],
    [2, 1],
  ],
} as const satisfies Record<string, Offsets>;

export type NamedShape = keyof typeof SHAPES;
/** `grow5` … `grow8`: a random connected cut-out of that many stones. */
export type GrownShape = 'grow5' | 'grow6' | 'grow7' | 'grow8';
export type ShapeId = NamedShape | GrownShape;

// ---- Levels ------------------------------------------------------------------------------------

/**
 * Which stone carries the number at the start:
 * - `first`: the first in reading order, so the child counts on;
 * - `last`: the last, so the child counts back;
 * - `middle`: the stone with the most neighbours (the heart of a cross);
 * - `any`: any stone.
 */
export type GivenRule = 'first' | 'last' | 'middle' | 'any';

/**
 * Where a cut-out may lie:
 * - `inner`: away from the rim, on 11–89 without the tens column, so no number is a round ten;
 * - `rim`: touching the left or right rim, where a row ends at a ten and the next starts at …1;
 * - `any`: anywhere.
 */
export type Zone = 'inner' | 'rim' | 'any';

export type GardenTrick =
  | 'rows'
  | 'columns'
  | 'corners'
  | 'cross'
  | 'pieces'
  | 'rim'
  | 'slants'
  | 'big'
  | 'ways'
  | 'longWays'
  | 'find'
  | 'riddles'
  | 'families'
  | 'secrets'
  | 'master';

/**
 * What a turn asks for:
 * - `fill`: write the missing numbers on a cut-out;
 * - `way`: Momo starts on a numbered stone and follows arrows; type the number she lands on;
 * - `find`: the whole garden lies blank; tap the stone a clue names;
 * - `family`: tap every stone of a family, such as all numbers with 7 ones.
 */
export type GardenTask = 'fill' | 'way' | 'find' | 'family';

/** How a level lays Momo's ways. */
export interface WayRule {
  /** Fewest and most arrows of a way. */
  readonly steps: readonly [number, number];
  /** The directions the arrows may point. */
  readonly ways: readonly Way[];
  /**
   * The way's stones rise and its arrows lie on the ground between them, so the child can walk
   * it with a finger. Without it only the start stone rises and the arrows show as chips.
   */
  readonly ground: boolean;
}

/**
 * What a find clue says:
 * - `number`: "Where is 47?";
 * - `tensOnes`: "4 tens and 7 ones";
 * - `rowsAbove` / `rowsBelow`: "3 rows above 74" (74 shows as an anchor);
 * - `after` / `before`: "the number after 40" (40 shows as an anchor);
 * - `rowEnd` / `rowStart`: "the end of row 8".
 */
export type ClueKind =
  | 'number'
  | 'tensOnes'
  | 'rowsAbove'
  | 'rowsBelow'
  | 'after'
  | 'before'
  | 'rowEnd'
  | 'rowStart';

/** How a level asks for stones on the whole garden. */
export interface FindRule {
  readonly clues: readonly ClueKind[];
  /**
   * The numbers on show from the start: `frame` is the top row and the left column (1–10 and
   * 1, 11 … 91), `corners` only 1, 10, 91 and 100.
   */
  readonly rulers: 'frame' | 'corners';
}

export interface GardenStage {
  readonly stage: number;
  readonly group: MessageKey;
  /** The rule card on the intro, also the level's skill id. */
  readonly trick: GardenTrick;
  /** The worked example on the level card. */
  readonly example: string;
  /** The cut-outs of an ordinary turn. */
  readonly shapes: readonly ShapeId[];
  /** The cut-outs of the last turn, the moon piece. */
  readonly finale: readonly ShapeId[];
  readonly given: readonly GivenRule[];
  readonly zone: Zone;
  /** Turns in a round, the moon piece included. */
  readonly turns: number;
  /** Three stars are needed to master the level. */
  readonly strict?: boolean;
  /**
   * The kinds of turn, taken in this order round and round; cut-outs only when left out. The
   * last turn, the moon piece, takes the last kind listed.
   */
  readonly tasks?: readonly GardenTask[];
  readonly way?: WayRule;
  readonly find?: FindRule;
  readonly family?: FamilyRule;
}

export const gardenStages: readonly GardenStage[] = [
  {
    stage: 1,
    group: 'gardenNeighbours',
    trick: 'rows',
    example: '34 · 35 · □',
    shapes: ['row3', 'row3', 'row4'],
    finale: ['row5'],
    given: ['first', 'first', 'any'],
    zone: 'inner',
    turns: 7,
  },
  {
    stage: 2,
    group: 'gardenNeighbours',
    trick: 'columns',
    example: '27 ↓ 37 ↓ □',
    shapes: ['col3', 'col3', 'col4'],
    finale: ['col4'],
    given: ['first', 'first', 'any'],
    zone: 'inner',
    turns: 7,
  },
  {
    stage: 3,
    group: 'gardenNeighbours',
    trick: 'corners',
    example: '45 → □ ↓ □',
    shapes: ['corner', 'corner', 'square'],
    finale: ['ell'],
    given: ['first', 'any'],
    zone: 'inner',
    turns: 8,
  },
  {
    stage: 4,
    group: 'gardenCutOuts',
    trick: 'cross',
    example: '□ ← 68 → □',
    shapes: ['cross'],
    finale: ['cross'],
    given: ['middle'],
    zone: 'any',
    turns: 6,
  },
  {
    stage: 5,
    group: 'gardenCutOuts',
    trick: 'pieces',
    example: '62 ↓ □ → □',
    shapes: ['ell', 'tee', 'zed', 'square', 'corner'],
    finale: ['stairs', 'cup'],
    given: ['any'],
    zone: 'any',
    turns: 8,
  },
  {
    stage: 6,
    group: 'gardenCutOuts',
    trick: 'rim',
    example: '39 · 40 ↓ □',
    shapes: ['corner', 'square', 'ell', 'tee', 'zed'],
    finale: ['grow5'],
    given: ['any'],
    zone: 'rim',
    // Two rims of ten stones have room for six cut-outs that keep clear of each other.
    turns: 6,
  },
  {
    stage: 7,
    group: 'gardenBigPieces',
    trick: 'slants',
    example: '62 ↘ 73 ↘ □',
    shapes: ['slant3', 'slant3', 'zigzag'],
    finale: ['slant4'],
    given: ['first', 'last', 'any'],
    zone: 'any',
    turns: 7,
  },
  {
    stage: 8,
    group: 'gardenBigPieces',
    trick: 'big',
    example: '□ □ 44 □ □ □',
    shapes: ['grow5', 'grow6', 'stairs', 'cup'],
    finale: ['grow7', 'grow8'],
    given: ['any'],
    zone: 'any',
    turns: 7,
    strict: true,
  },
  {
    stage: 9,
    group: 'gardenWays',
    trick: 'ways',
    example: '32 → → ↓ □',
    shapes: [],
    finale: [],
    given: ['first'],
    zone: 'any',
    turns: 7,
    tasks: ['way'],
    way: { steps: [2, 3], ways: ['right', 'down'], ground: true },
  },
  {
    stage: 10,
    group: 'gardenWays',
    trick: 'longWays',
    example: '71 ↑ ↑ → → → □',
    shapes: [],
    finale: [],
    given: ['first'],
    zone: 'any',
    turns: 7,
    tasks: ['way'],
    way: { steps: [4, 6], ways: ['right', 'left', 'down', 'up'], ground: false },
  },
  {
    stage: 11,
    group: 'gardenWhole',
    trick: 'find',
    example: '47 = ?',
    shapes: [],
    finale: [],
    given: ['first'],
    zone: 'any',
    turns: 10,
    tasks: ['find'],
    find: { clues: ['number', 'number', 'tensOnes'], rulers: 'frame' },
  },
  {
    stage: 12,
    group: 'gardenWhole',
    trick: 'riddles',
    example: '74 ↑ ↑ ↑ ?',
    shapes: [],
    finale: [],
    given: ['first'],
    zone: 'any',
    turns: 10,
    tasks: ['find'],
    find: {
      clues: ['rowsAbove', 'rowsBelow', 'after', 'before', 'rowEnd', 'rowStart', 'tensOnes'],
      rulers: 'corners',
    },
  },
  {
    stage: 13,
    group: 'gardenWhole',
    trick: 'master',
    example: '□ 44 □ · → ↓ · ?',
    shapes: ['grow5', 'stairs', 'cup', 'cross', 'zigzag'],
    finale: ['grow6', 'grow7'],
    given: ['any'],
    zone: 'any',
    turns: 9,
    strict: true,
    tasks: ['find', 'way', 'fill'],
    way: { steps: [3, 5], ways: ['right', 'left', 'down', 'up'], ground: false },
    find: { clues: ['rowsAbove', 'rowsBelow', 'after', 'before', 'tensOnes'], rulers: 'corners' },
  },
  {
    stage: 14,
    group: 'gardenFamilies',
    trick: 'families',
    example: '7 · 17 · 27 · □',
    shapes: [],
    finale: [],
    given: ['first'],
    zone: 'any',
    turns: 6,
    tasks: ['family'],
    family: { kinds: ['ones', 'tens'], rulers: 'frame', example: false },
  },
  {
    stage: 15,
    group: 'gardenFamilies',
    trick: 'secrets',
    example: '16 · 25 · 34 · □',
    shapes: [],
    finale: [],
    given: ['first'],
    zone: 'any',
    turns: 6,
    tasks: ['family'],
    family: { kinds: ['twins', 'between', 'sum', 'ones'], rulers: 'corners', example: true },
  },
];

export const gardenLevels: readonly Level[] = gardenStages.map((stage) => ({
  id: `garden-${stage.stage}`,
  example: stage.example,
  title: `garden${stage.stage}` as MessageKey,
  description: `garden${stage.stage}Help` as MessageKey,
  skills: ['hundred-square', stage.trick],
  format: 'garden',
  group: stage.group,
}));
