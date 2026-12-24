import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';
import { pick, randomInt, shuffle, type Random } from '../../core/random';
import {
  dealFamily,
  type Family,
  familyKey,
  type FamilyKind,
  type FamilyRule,
} from './garden-families';

/**
 * The Hundred Garden: a hundred stepping stones in ten rows of ten, numbered like the
 * Hunderterfeld of the school book (1 top left, 100 bottom right). Momo the moon rabbit shows a
 * cut-out of the garden with one number on it, and the child writes the numbers on the other
 * stones: one step right is one more, one step down is ten more.
 *
 * Everything here is pure: the board, the cut-out shapes, the levels, the round generator, the
 * rule a slip is told by, scoring, stars and the firefly pace. The page and the scenes only draw
 * what it says.
 */

// ---- The board ---------------------------------------------------------------------------------

export const SIDE = 10;
export const STONES = SIDE * SIDE;

/** Row of a stone, 0 at the top (1–10) to 9 at the bottom (91–100). */
export const rowOf = (stone: number) => Math.floor((stone - 1) / SIDE);
/** Column of a stone, 0 on the left (1, 11, 21 …) to 9 on the right (10, 20, 30 …). */
export const colOf = (stone: number) => (stone - 1) % SIDE;
export const stoneAt = (row: number, col: number) => row * SIDE + col + 1;
export const onBoard = (row: number, col: number) =>
  row >= 0 && row < SIDE && col >= 0 && col < SIDE;

/** A step to a stone that shares a side. */
export type Way = 'right' | 'left' | 'down' | 'up';
/** A step to a stone that only shares a corner: two steps in one. */
export type Slant = 'downRight' | 'downLeft' | 'upRight' | 'upLeft';
export type Link = Way | Slant;

export const WAYS: readonly Way[] = ['right', 'left', 'down', 'up'];
const SLANTS: readonly Slant[] = ['downRight', 'downLeft', 'upRight', 'upLeft'];

const DELTA: Record<Link, readonly [row: number, col: number]> = {
  right: [0, 1],
  left: [0, -1],
  down: [1, 0],
  up: [-1, 0],
  downRight: [1, 1],
  downLeft: [1, -1],
  upRight: [-1, 1],
  upLeft: [-1, -1],
};

/** What a step changes the number by: the rule the whole game teaches. */
export const CHANGE: Record<Link, number> = {
  right: 1,
  left: -1,
  down: 10,
  up: -10,
  downRight: 11,
  downLeft: 9,
  upRight: -9,
  upLeft: -11,
};

/** The stone one step away, or null where the garden ends (rows never wrap around). */
export function stepFrom(stone: number, link: Link): number | null {
  const [dRow, dCol] = DELTA[link];
  const row = rowOf(stone) + dRow;
  const col = colOf(stone) + dCol;
  return onBoard(row, col) ? stoneAt(row, col) : null;
}

/** How to step from one stone to a stone beside it (sides first, then corners), or null. */
export function linkBetween(from: number, to: number): Link | null {
  return [...WAYS, ...SLANTS].find((link) => stepFrom(from, link) === to) ?? null;
}

// ---- Cut-out shapes ----------------------------------------------------------------------------

type Offsets = readonly (readonly [row: number, col: number])[];

/** The named cut-outs, each in one orientation; a level may turn and flip them. */
const SHAPES = {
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

type NamedShape = keyof typeof SHAPES;
/** `grow5` … `grow8`: a random connected cut-out of that many stones. */
export type GrownShape = 'grow5' | 'grow6' | 'grow7' | 'grow8';
export type ShapeId = NamedShape | GrownShape;

/** Shapes that keep their orientation: a row stays a row, a column a column. */
const UPRIGHT: readonly ShapeId[] = ['row3', 'row4', 'row5', 'col3', 'col4'];
/** The widest and tallest a cut-out may be, so it stays readable on a phone. */
const MAX_SPAN = 4;

function normalised(offsets: Offsets): Offsets {
  const top = Math.min(...offsets.map(([row]) => row));
  const left = Math.min(...offsets.map(([, col]) => col));
  return offsets
    .map(([row, col]) => [row - top, col - left] as const)
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

/** A shape turned by quarter turns and flipped, picked at random. */
function turned(offsets: Offsets, random: Random): Offsets {
  let cells: Offsets = offsets;
  for (let turn = randomInt(random, 0, 3); turn > 0; turn--)
    cells = cells.map(([row, col]) => [col, -row] as const);
  if (random() < 0.5) cells = cells.map(([row, col]) => [row, -col] as const);
  return normalised(cells);
}

/** A random connected shape of `size` stones no wider or taller than `MAX_SPAN`. */
function grown(size: number, random: Random): Offsets {
  for (;;) {
    const cells: [number, number][] = [[0, 0]];
    while (cells.length < size) {
      const [row, col] = pick(random, cells);
      const [dRow, dCol] = DELTA[pick(random, WAYS)];
      const next: [number, number] = [row + dRow, col + dCol];
      if (cells.some(([r, c]) => r === next[0] && c === next[1])) continue;
      const rows = [...cells, next].map(([r]) => r);
      const cols = [...cells, next].map(([, c]) => c);
      if (Math.max(...rows) - Math.min(...rows) >= MAX_SPAN) continue;
      if (Math.max(...cols) - Math.min(...cols) >= MAX_SPAN) continue;
      cells.push(next);
    }
    const shape = normalised(cells);
    // A straight line is a row or column level's shape, not a cut-out to puzzle over.
    const straight = shape.every(([row]) => row === 0) || shape.every(([, col]) => col === 0);
    if (!straight) return shape;
  }
}

function shapeOffsets(shape: ShapeId, random: Random): Offsets {
  if (shape.startsWith('grow')) return grown(Number(shape.slice(4)), random);
  const offsets = SHAPES[shape as NamedShape];
  return UPRIGHT.includes(shape) ? offsets : turned(offsets, random);
}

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

/** The kinds of turn played by tapping on the whole garden, without the number pad. */
export const onWholeGarden = (task: GardenTask) => task === 'find' || task === 'family';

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

export const TOTAL_STAGES = gardenStages.length;

export const gardenLevels: readonly Level[] = gardenStages.map((stage) => ({
  id: `garden-${stage.stage}`,
  example: stage.example,
  title: `garden${stage.stage}` as MessageKey,
  description: `garden${stage.stage}Help` as MessageKey,
  skills: ['hundred-square', stage.trick],
  format: 'garden',
  group: stage.group,
}));

export function gardenStage(id: string | null | undefined): GardenStage | undefined {
  const match = /^garden-([1-9]\d*)$/.exec(id ?? '');
  return match ? gardenStages.find((stage) => stage.stage === Number(match[1])) : undefined;
}

/** Where a level sits in the list, counting from 1: the number a child sees. */
export function gardenPosition(stage: GardenStage): number {
  return gardenStages.indexOf(stage) + 1;
}

// ---- Rounds ------------------------------------------------------------------------------------

/** A find turn's clue: what it says, the stone it means and the number it leans on. */
export interface FindClue {
  readonly kind: ClueKind;
  /** The stone to tap. */
  readonly target: number;
  /** `rowsAbove` / `rowsBelow`: how many rows. `rowEnd` / `rowStart`: which row, from 1. */
  readonly count?: number;
  /** The number the clue starts from ("3 rows above 74"): it shows on its stone. */
  readonly anchor?: number;
}

/**
 * One turn. A cut-out (`fill`) has a number on some of its stones and the child writes the
 * rest. A way (`way`) has `route` and `steps`: the child types the number of the last stone.
 * A find (`find`) has a `clue` and no cut-out: the child taps the stone on the whole garden.
 */
export interface GardenItem {
  readonly task: GardenTask;
  /** The cut-out's shape; the name of the task for the other kinds of turn. */
  readonly shape: ShapeId | 'way' | 'find' | 'family';
  /**
   * The stones that rise from the grass, in counting order: the cut-out, the stones of a way
   * walked on the ground (or only its start), nothing on a find turn.
   */
  readonly cells: readonly number[];
  /** The stones whose number shows from the start. */
  readonly given: readonly number[];
  /** The moon piece that ends the round, worth double. */
  readonly finale: boolean;
  /** A way: every stone Momo steps on, from her start to where she lands. */
  readonly route?: readonly number[];
  /** A way: its arrows, one per step. */
  readonly steps?: readonly Way[];
  /** A way: its stones rise and the arrows lie on the ground between them. */
  readonly ground?: boolean;
  /** A find: the clue. */
  readonly clue?: FindClue;
  /** A family: its rule and every stone of it. */
  readonly family?: Family;
}

/** The stones of a cut-out without a number at the start, in counting order. */
export function blanks(item: GardenItem): number[] {
  return item.cells.filter((stone) => !item.given.includes(stone));
}

/**
 * The stones whose number the child types this turn: a cut-out's blanks, the last stone of a
 * way, none on the whole garden (there the child taps).
 */
export function asks(item: GardenItem): number[] {
  if (item.task === 'way') return [item.route!.at(-1)!];
  return onWholeGarden(item.task) ? [] : blanks(item);
}

/** The stone a turn ends on: where Momo lands, or the stone to find. */
export function goal(item: GardenItem): number | null {
  if (item.task === 'way') return item.route!.at(-1)!;
  return item.task === 'find' ? item.clue!.target : null;
}

/** What a level asks for on the whole garden, if it does. */
export const wholeRule = (stage: GardenStage) => stage.find ?? stage.family;

/** The stones of a family the child has to light. */
export const familyLeft = ({ members, start }: Family) =>
  members.filter((stone) => !start.includes(stone));

/** The numbers on show over a whole find level, from the first turn on. */
export function rulerStones(rule: Pick<FindRule, 'rulers'>): number[] {
  if (rule.rulers === 'corners') return [1, SIDE, STONES - SIDE + 1, STONES];
  const top = Array.from({ length: SIDE }, (_, col) => stoneAt(0, col));
  const side = Array.from({ length: SIDE - 1 }, (_, row) => stoneAt(row + 1, 0));
  return [...top, ...side];
}

function inZone(cells: readonly number[], zone: Zone): boolean {
  if (zone === 'any') return true;
  const cols = cells.map(colOf);
  const rows = cells.map(rowOf);
  if (zone === 'rim') return cols.includes(0) || cols.includes(SIDE - 1);
  return Math.min(...rows) >= 1 && Math.max(...rows) <= SIDE - 2 && Math.max(...cols) <= SIDE - 2;
}

function pickGiven(cells: readonly number[], rule: GivenRule, random: Random): number {
  if (rule === 'first') return cells[0];
  if (rule === 'last') return cells[cells.length - 1];
  if (rule === 'any') return pick(random, cells);
  const sides = (stone: number) =>
    WAYS.filter((way) => cells.includes(stepFrom(stone, way) ?? 0)).length;
  const most = Math.max(...cells.map(sides));
  return pick(
    random,
    cells.filter((stone) => sides(stone) === most),
  );
}

/** Whether a stone lies on, or shares a side with, any of the stones already used. */
function crowds(stone: number, used: ReadonlySet<number>): boolean {
  return used.has(stone) || WAYS.some((way) => used.has(stepFrom(stone, way) ?? 0));
}

/**
 * Lays one cut-out of a shape in the garden. It keeps clear of the stones already lit this
 * round (`used`), so a number on show never gives a later answer away; when the garden is too
 * full for that, it only avoids lying on them.
 */
export function placePiece(
  stage: GardenStage,
  shape: ShapeId,
  used: ReadonlySet<number>,
  finale: boolean,
  random: Random = Math.random,
): GardenItem {
  for (let attempt = 0; ; attempt++) {
    const offsets = shapeOffsets(shape, random);
    const height = Math.max(...offsets.map(([row]) => row)) + 1;
    const width = Math.max(...offsets.map(([, col]) => col)) + 1;
    const top = randomInt(random, 0, SIDE - height);
    // A rim cut-out is laid against the left or the right rim rather than hoped for.
    const left =
      stage.zone === 'rim' && attempt < 400
        ? pick(random, [0, SIDE - width])
        : randomInt(random, 0, SIDE - width);
    const cells = offsets.map(([row, col]) => stoneAt(top + row, left + col)).sort((a, b) => a - b);
    // In a full garden the clear ring around lit stones gives way first, then the zone; a
    // cut-out only ever lies on a lit stone when nothing else is left.
    if (attempt < 400 && !inZone(cells, stage.zone)) continue;
    const taken =
      attempt < 200 ? cells.some((stone) => crowds(stone, used)) : cells.some((s) => used.has(s));
    if (taken && attempt < 2000) continue;
    const given = pickGiven(cells, pick(random, stage.given), random);
    return { task: 'fill', shape, cells, given: [given], finale };
  }
}

/** The widest and tallest a way may spread, so its stones stay large on a phone. */
const WAY_SPAN = { cols: 5, rows: 4 } as const;

const BACK: Record<Way, Way> = { right: 'left', left: 'right', down: 'up', up: 'down' };

/**
 * Lays one of Momo's ways: a start stone and a few arrows, never straight back the way she
 * came and never onto a stone twice, so each arrow is a new step to count. It keeps clear of
 * lit stones like a cut-out does. The moon piece takes the longest way the level has.
 */
export function placeWay(
  rule: WayRule,
  used: ReadonlySet<number>,
  finale: boolean,
  random: Random = Math.random,
): GardenItem {
  for (let attempt = 0; ; attempt++) {
    const count = finale ? rule.steps[1] : randomInt(random, rule.steps[0], rule.steps[1]);
    const route = [randomInt(random, 1, STONES)];
    const steps: Way[] = [];
    while (steps.length < count) {
      const open = rule.ways.filter((way) => {
        const next = stepFrom(route.at(-1)!, way);
        return next !== null && !route.includes(next) && way !== BACK[steps.at(-1) ?? way];
      });
      if (!open.length) break;
      const way = pick(random, open);
      steps.push(way);
      route.push(stepFrom(route.at(-1)!, way)!);
    }
    if (steps.length < count) continue;
    const cols = route.map(colOf);
    const rows = route.map(rowOf);
    if (Math.max(...cols) - Math.min(...cols) >= WAY_SPAN.cols) continue;
    if (Math.max(...rows) - Math.min(...rows) >= WAY_SPAN.rows) continue;
    // A way that only ever goes one direction is a row or a column; ask for a turn in it.
    if (count >= 3 && rule.ways.length > 1 && new Set(steps).size < 2 && attempt < 400) continue;
    const taken =
      attempt < 300 ? route.some((stone) => crowds(stone, used)) : route.some((s) => used.has(s));
    if (taken && attempt < 2000) continue;
    return {
      task: 'way',
      shape: 'way',
      cells: rule.ground ? [...route].sort((a, b) => a - b) : [route[0]],
      given: [route[0]],
      finale,
      route,
      steps,
      ground: rule.ground,
    };
  }
}

/** What a way adds up to: +1 and +10 for each arrow right and down, less for left and up. */
export function wayChange(steps: readonly Way[]): number {
  return steps.reduce((sum, way) => sum + CHANGE[way], 0);
}

function clueFor(kind: ClueKind, target: number, random: Random): FindClue | null {
  const row = rowOf(target);
  const col = colOf(target);
  switch (kind) {
    case 'number':
      return { kind, target };
    case 'tensOnes':
      // 30 is "3 tens and 0 ones", which a child reads as row 3: keep to numbers with ones.
      return col < SIDE - 1 && target > SIDE ? { kind, target } : null;
    case 'rowsAbove':
    case 'rowsBelow': {
      // The anchor lies below the target for "above", and above it for "below".
      const reach = kind === 'rowsAbove' ? SIDE - 1 - row : row;
      if (reach < 1) return null;
      const count = randomInt(random, 1, Math.min(reach, 4));
      const anchor = stoneAt(kind === 'rowsAbove' ? row + count : row - count, col);
      return { kind, target, count, anchor };
    }
    case 'after':
      return target > 1 ? { kind, target, anchor: target - 1 } : null;
    case 'before':
      return target < STONES ? { kind, target, anchor: target + 1 } : null;
    case 'rowEnd':
      return col === SIDE - 1 ? { kind, target, count: row + 1 } : null;
    case 'rowStart':
      return col === 0 ? { kind, target, count: row + 1 } : null;
  }
}

/**
 * Asks for one stone on the whole garden. The stone is not on show already (a ruler, a lit
 * stone, an earlier target or its anchor), and neither is the number the clue leans on.
 */
export function placeFind(
  rule: FindRule,
  used: ReadonlySet<number>,
  finale: boolean,
  random: Random = Math.random,
  asked?: ClueKind,
): GardenItem {
  const rulers = rulerStones(rule);
  for (let attempt = 0; ; attempt++) {
    // The kind asked for gives way when the garden has no room left for it.
    const kind = asked !== undefined && attempt < 300 ? asked : pick(random, rule.clues);
    const target =
      kind === 'rowEnd' || kind === 'rowStart'
        ? stoneAt(randomInt(random, 1, SIDE - 2), kind === 'rowEnd' ? SIDE - 1 : 0)
        : randomInt(random, 1, STONES);
    const clue = clueFor(kind, target, random);
    if (!clue) continue;
    if (used.has(target) || rulers.includes(target)) continue;
    // An anchor already lit is fine, but a fresh one reads better as "the number the clue names".
    if (clue.anchor !== undefined && used.has(clue.anchor) && attempt < 500) continue;
    return {
      task: 'find',
      shape: 'find',
      cells: [],
      given: clue.anchor === undefined ? [] : [clue.anchor],
      finale,
      clue,
    };
  }
}

/** Deals a family the round has not had yet. */
export function placeFamily(
  rule: FamilyRule,
  dealt: readonly GardenItem[],
  finale: boolean,
  random: Random = Math.random,
  kind: FamilyKind = pick(random, rule.kinds),
): GardenItem {
  const taken = new Set(dealt.flatMap(({ family }) => (family ? [familyKey(family)] : [])));
  const family = dealFamily(rule, rulerStones(rule), taken, kind, random);
  // The two ends of "between 37 and 43" show their number, though they do not belong.
  return {
    task: 'family',
    shape: 'family',
    cells: [],
    given: family.ends ?? family.start,
    finale,
    family,
  };
}

/** The kind of turn a level asks for on a given turn of the round. */
export function taskOf(stage: GardenStage, turn: number): GardenTask {
  const tasks = stage.tasks ?? ['fill'];
  return turn === stage.turns - 1 ? tasks.at(-1)! : tasks[turn % tasks.length];
}

/** The stones a turn puts on show for the rest of the round once it is finished. */
export function litBy(item: GardenItem): readonly number[] {
  if (item.task === 'way') return item.route!;
  if (item.task === 'family') return item.family!.members;
  return item.task === 'find' ? [item.clue!.target, ...item.given] : item.cells;
}

/** One way to lay a round, and how many of its turns ended up beside a lit stone. */
function layRound(stage: GardenStage, random: Random) {
  const used = new Set<number>();
  const items: GardenItem[] = [];
  let crowded = 0;
  // Every shape of the level, and every kind of clue, turns up before one repeats.
  let bag: ShapeId[] = [];
  let clues: ClueKind[] = [];
  let families: FamilyKind[] = [];
  for (let turn = 0; turn < stage.turns; turn++) {
    const finale = turn === stage.turns - 1;
    const task = taskOf(stage, turn);
    let item: GardenItem;
    if (task === 'way') {
      item = placeWay(stage.way!, used, finale, random);
      if (item.route!.some((stone) => crowds(stone, used))) crowded++;
    } else if (task === 'find') {
      if (!clues.length) clues = shuffle(random, stage.find!.clues);
      item = placeFind(stage.find!, used, finale, random, clues.pop());
    } else if (task === 'family') {
      if (!families.length) families = shuffle(random, stage.family!.kinds);
      item = placeFamily(stage.family!, items, finale, random, families.pop());
    } else {
      if (!bag.length) bag = shuffle(random, stage.shapes);
      const shape = finale ? pick(random, stage.finale) : bag.pop()!;
      item = placePiece(stage, shape, used, finale, random);
      if (item.cells.some((stone) => crowds(stone, used)) || !inZone(item.cells, stage.zone))
        crowded++;
    }
    for (const stone of litBy(item)) used.add(stone);
    items.push(item);
  }
  return { items, crowded };
}

/** How many times a round is laid afresh to find one with every cut-out apart. */
const LAY_TRIES = 40;

/**
 * A round: the level's cut-outs laid apart from each other, the moon piece last. Laying them
 * one by one can paint the garden into a corner, so a round that ended with a cut-out beside a
 * lit stone is laid again; the tidiest try wins.
 */
export function createRound(stage: GardenStage, random: Random = Math.random): GardenItem[] {
  let best = layRound(stage, random);
  for (let attempt = 1; attempt < LAY_TRIES && best.crowded > 0; attempt++) {
    const next = layRound(stage, random);
    if (next.crowded < best.crowded) best = next;
  }
  return best.items;
}

/** Missed cut-outs come back as a new one of the same shape, at most this many a round. */
export const MAX_REPEATS = 2;

/**
 * Puts a fresh cut-out of the missed shape before the moon piece, unless the round already took
 * enough. It lies somewhere new, since the missed one will be lit on the board by then.
 */
export function withRepeat(
  stage: GardenStage,
  items: readonly GardenItem[],
  index: number,
  repeats: number,
  random: Random = Math.random,
): GardenItem[] | null {
  if (repeats >= MAX_REPEATS || index >= items.length - 1) return null;
  const used = new Set(items.flatMap((item) => [...litBy(item)]));
  const missed = items[index];
  const again =
    missed.task === 'way'
      ? placeWay(stage.way!, used, false, random)
      : missed.task === 'find'
        ? // The same kind of clue again, so the riddle that went wrong is the one practised.
          placeFind(stage.find!, used, false, random, missed.clue!.kind)
        : missed.task === 'family'
          ? placeFamily(stage.family!, items, false, random, missed.family!.kind)
          : placePiece(stage, missed.shape as ShapeId, used, false, random);
  const next = [...items];
  next.splice(items.length - 1, 0, again);
  return next;
}

// ---- Filling a cut-out -------------------------------------------------------------------------

/** The order the child is led through: on from a known number first, back from it last. */
const LEAD: readonly Link[] = [
  'right',
  'down',
  'left',
  'up',
  'downRight',
  'downLeft',
  'upRight',
  'upLeft',
];

/**
 * How the child can reach a blank stone from a number already on the cut-out: the known stone
 * to start from and the step to take. Null when no known stone touches it yet.
 */
export function wayTo(
  stone: number,
  known: readonly number[],
): { readonly from: number; readonly link: Link } | null {
  for (const link of LEAD) {
    const from = known.find((other) => stepFrom(other, link) === stone);
    if (from !== undefined) return { from, link };
  }
  return null;
}

/** The blank stone to write next: the easiest step from a number already there. */
export function nextBlank(item: GardenItem, filled: readonly number[]): number | null {
  const known = [...item.given, ...filled];
  const open = item.cells.filter((stone) => !known.includes(stone));
  if (!open.length) return null;
  for (const link of LEAD) {
    const reachable = open.filter((stone) => known.some((k) => stepFrom(k, link) === stone));
    if (reachable.length) return reachable[0];
  }
  return open[0];
}

/** What a slip is told by: the rule of the step, never the number. */
export type SlipRule = Link | 'apart' | 'swapped';

/**
 * Why a tap on the whole garden missed, as the rule to try again with: the column was right
 * (look at the tens: another row), the row was right (look at the ones: along the row), or
 * neither.
 */
export type FindSlip = 'findRow' | 'findStone' | 'findBoth';

export function findSlip(target: number, tapped: number): FindSlip {
  if (colOf(target) === colOf(tapped)) return 'findRow';
  return rowOf(target) === rowOf(tapped) ? 'findStone' : 'findBoth';
}

/**
 * Why a typed number is wrong, as the rule to try again with. Swapped digits (54 for 45) get
 * their own word; otherwise it is the step from the nearest known stone, or `apart` when the
 * stone touches no known number yet.
 */
export function slipRule(stone: number, typed: number, known: readonly number[]): SlipRule {
  const swapped =
    stone >= 10 && stone < 100 && typed === (stone % 10) * 10 + Math.floor(stone / 10);
  if (swapped && typed !== stone) return 'swapped';
  return wayTo(stone, known)?.link ?? 'apart';
}

/**
 * A turn is a clean one without a slip. A family has eight or more stones to tap, small ones on
 * a phone, so one finger that lands on the stone next door is forgiven there.
 */
export const isClean = (item: GardenItem, slips: number) =>
  slips <= (item.task === 'family' ? 1 : 0);

// ---- Scoring -----------------------------------------------------------------------------------

/** Three clean cut-outs in a row bring moonlight: the stones glow and points double. */
export const GOLDEN_STREAK = 3;
/** Fireflies hover over every cut-out; the ones still there when it is done are caught. */
export const FIREFLIES = 3;

export interface TurnScore {
  /** Every stone was right on the first try. */
  readonly clean: boolean;
  /** Fireflies caught with this cut-out. */
  readonly fireflies: number;
  readonly golden: boolean;
  readonly finale: boolean;
  /** A missed shape that came back: it counts, but for fewer points. */
  readonly repeat: boolean;
}

export const POINTS = { piece: 10, clean: 10, firefly: 5 } as const;

/** Points for a finished cut-out, doubled by moonlight and by the moon piece. */
export function turnPoints(score: TurnScore): number {
  if (score.repeat) return POINTS.piece / 2;
  const base = POINTS.piece + (score.clean ? POINTS.clean : 0);
  const doubled = base * (score.golden ? 2 : 1) * (score.finale ? 2 : 1);
  return doubled + score.fireflies * POINTS.firefly;
}

/** Round stars from clean cut-outs: three quarters earn three, half earn two. */
export function roundStars(clean: number, turns: number): 1 | 2 | 3 {
  const share = clean / turns;
  return share >= 0.75 ? 3 : share >= 0.5 ? 2 : 1;
}

export function isMastered(stage: GardenStage, stars: number) {
  return stars >= (stage.strict ? 3 : 2);
}

// ---- The fireflies' pace -----------------------------------------------------------------------

/** How long the fireflies wait for each stone to be written. */
export const GARDEN_PACES = [
  { id: 'off', label: 'paceOff', seconds: 0 },
  { id: 'relaxed', label: 'paceRelaxed', seconds: 14 },
  { id: 'normal', label: 'paceNormal', seconds: 9 },
  { id: 'fast', label: 'paceFast', seconds: 6 },
] as const;

export type GardenPace = (typeof GARDEN_PACES)[number]['id'];

/** Seconds to look at a new cut-out before the first stone, at any pace. */
const LOOK_SECONDS = 4;

/** Seconds until the last firefly has flown off: a look, then the pace for every blank stone. */
export function turnSeconds(pace: GardenPace, blankStones: number): number {
  const base = GARDEN_PACES.find((option) => option.id === pace)!.seconds;
  return base ? LOOK_SECONDS + base * blankStones : 0;
}

/**
 * How much there is to do on a turn, counted in stones to write: a cut-out's blanks, half the
 * arrows of a way (they are added in the head, then one number is typed), one for a find.
 */
export function turnWork(item: GardenItem): number {
  if (item.task === 'way') return Math.max(1, Math.ceil(item.steps!.length / 2));
  // The stones of a family come quickly once its picture is seen.
  if (item.task === 'family') return Math.ceil(familyLeft(item.family!).length / 3);
  return item.task === 'find' ? 1 : blanks(item).length;
}

/** The shortest and longest wait a level has at this pace, for the level card. */
export function paceRange(pace: GardenPace, stage: GardenStage): readonly [number, number] {
  const tasks = stage.tasks ?? ['fill'];
  const work: number[] = [];
  if (tasks.includes('fill'))
    work.push(
      ...[...stage.shapes, ...stage.finale].map(
        (shape) =>
          (shape.startsWith('grow') ? Number(shape.slice(4)) : SHAPES[shape as NamedShape].length) -
          1,
      ),
    );
  if (tasks.includes('way')) work.push(...stage.way!.steps.map((n) => Math.ceil(n / 2)));
  if (tasks.includes('find')) work.push(1);
  // Four to nine stones to light, see `turnWork`.
  if (tasks.includes('family')) work.push(...(stage.family!.example ? [2, 3] : [3]));
  return [turnSeconds(pace, Math.min(...work)), turnSeconds(pace, Math.max(...work))];
}

/** Fireflies still hovering once `share` of the time is left (1 at the start, 0 at the end). */
export function firefliesLeft(share: number): number {
  return Math.max(0, Math.min(FIREFLIES, Math.ceil(share * FIREFLIES)));
}

export function parseGardenPace(value: unknown): GardenPace {
  return GARDEN_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}
