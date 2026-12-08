import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';
import { pick, randomInt, shuffle, type Random } from '../../core/random';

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
  | 'big';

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

/** One turn: a cut-out of the garden with a number on some of its stones. */
export interface GardenItem {
  readonly shape: ShapeId;
  /** The stones of the cut-out, in counting order. */
  readonly cells: readonly number[];
  /** The stones whose number shows from the start. */
  readonly given: readonly number[];
  /** The moon piece that ends the round, worth double. */
  readonly finale: boolean;
}

/** The stones the child fills in, in counting order. */
export function blanks(item: GardenItem): number[] {
  return item.cells.filter((stone) => !item.given.includes(stone));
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
    return { shape, cells, given: [given], finale };
  }
}

/** One way to lay a round, and how many of its cut-outs ended up beside a lit stone. */
function layRound(stage: GardenStage, random: Random) {
  const used = new Set<number>();
  const items: GardenItem[] = [];
  let crowded = 0;
  // Every shape of the level turns up before one repeats.
  let bag: ShapeId[] = [];
  for (let turn = 0; turn < stage.turns; turn++) {
    const finale = turn === stage.turns - 1;
    if (!bag.length) bag = shuffle(random, stage.shapes);
    const shape = finale ? pick(random, stage.finale) : bag.pop()!;
    const item = placePiece(stage, shape, used, finale, random);
    if (item.cells.some((stone) => crowds(stone, used)) || !inZone(item.cells, stage.zone))
      crowded++;
    for (const stone of item.cells) used.add(stone);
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
  const used = new Set(items.flatMap((item) => item.cells));
  const again = placePiece(stage, items[index].shape, used, false, random);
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

/** The shortest and longest wait a level has at this pace, for the level card. */
export function paceRange(pace: GardenPace, stage: GardenStage): readonly [number, number] {
  const sizes = [...stage.shapes, ...stage.finale].map((shape) =>
    shape.startsWith('grow') ? Number(shape.slice(4)) : SHAPES[shape as NamedShape].length,
  );
  return [turnSeconds(pace, Math.min(...sizes) - 1), turnSeconds(pace, Math.max(...sizes) - 1)];
}

/** Fireflies still hovering once `share` of the time is left (1 at the start, 0 at the end). */
export function firefliesLeft(share: number): number {
  return Math.max(0, Math.min(FIREFLIES, Math.ceil(share * FIREFLIES)));
}

export function parseGardenPace(value: unknown): GardenPace {
  return GARDEN_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}
