import {
  groupOf,
  isWallLevel,
  levelAfter,
  levelPosition,
  levels,
  Pace,
  paces,
  Rating,
  WallGroup,
  WallLevel,
} from './wall-cards';
export { groupOf, isWallLevel, levelAfter, levelPosition, levels, paces };
export type { Pace, Rating, WallGroup, WallLevel };

/**
 * Pure number-wall puzzle logic. A wall is a pyramid of bricks: each brick above holds the sum
 * of the two bricks it rests on, or their product in a times wall. Rows count from the bottom
 * (row 0).
 */
export interface BrickId {
  readonly row: number;
  readonly col: number;
}
/**
 * What the child does with a wall: fill its gaps; fill two gaps that hold the same number; find
 * the one brick the troll swapped and put it right; or swap the loose bottom bricks until the
 * top shows the wanted number.
 */
export type WallKind = 'gaps' | 'twins' | 'wrong' | 'order';
export interface Wall {
  readonly level: WallLevel;
  /** Which wall of the level's plan this is, from 0; it picks the rules. */
  readonly step?: number;
  /** Rows from the bottom up; row 0 is the longest. Always the right numbers. */
  readonly rows: readonly (readonly number[])[];
  readonly missing: readonly BrickId[];
  /** Each brick above is the product, not the sum. */
  readonly times?: boolean;
  /** The two hidden neighbours that hold the same number. */
  readonly twins?: readonly [BrickId, BrickId];
  /** The number the troll painted on the one brick in `missing`. */
  readonly wrong?: number;
  /** How the loose bottom bricks lie at the start; `rows` holds one order that is right. */
  readonly start?: readonly number[];
}
export type Random = () => number;
/** The usual number of walls in a level; quick small walls come in longer runs. */
export const WALLS_PER_WORLD = 5;
/** Which bricks are hidden: the top, one bottom brick, any bricks, everything above the bottom
 * row (build it up), one bottom brick plus others (work up and down), or any but the top, which
 * is given (work down). */
export type MissingPattern = 'top' | 'bottom' | 'any' | 'buildUp' | 'mixed' | 'down';
export interface LevelRules {
  readonly kind?: WallKind;
  readonly times?: boolean;
  /** Bricks in the bottom row, which is also the number of rows. */
  readonly rowCount: 2 | 3 | 4 | 5;
  readonly minBottom: number;
  readonly maxBottom: number;
  readonly maxTop: number;
  /** The top brick is always this number. */
  readonly exactTop?: number;
  /** Bottom bricks are multiples of this: with 10, 3 and 4 stand for 30 and 40 and make 70. */
  readonly unit?: 5 | 10;
  readonly pattern: MissingPattern;
  /** Hidden bricks for the `any`, `mixed` and `down` patterns, and for walls with twins. */
  readonly missingCount: number;
  /** Walls must need at least this many take-away steps (working a brick out from above). */
  readonly minSubtractions?: number;
  /** Walls must also need at least this many steps up. */
  readonly minAdditions?: number;
  /** Every hidden bottom brick lies at least this many steps deep: the child works down row by
   * row instead of finding it with one take-away. */
  readonly bottomDepth?: number;
  /** Loose bricks start exactly this many swaps away from the wanted top. */
  readonly swaps?: number;
  /** Walls in one run of this level: about two to four minutes of building. */
  readonly walls: number;
  /** What is different about each wall of the run, in order; a run grows harder with it. */
  readonly plan?: readonly Partial<Omit<LevelRules, 'walls' | 'plan'>>[];
}
/** The most a brick under the top of a times wall holds, so every step stays in the tables. */
const TABLES_TO = 10;
const RULES: Readonly<Record<WallLevel, LevelRules>> = {
  5: {
    rowCount: 2,
    minBottom: 0,
    maxBottom: 5,
    maxTop: 10,
    pattern: 'top',
    missingCount: 1,
    walls: 8,
  },
  1: {
    rowCount: 2,
    minBottom: 0,
    maxBottom: 10,
    maxTop: 20,
    pattern: 'top',
    missingCount: 1,
    walls: 8,
  },
  2: {
    rowCount: 2,
    minBottom: 0,
    maxBottom: 10,
    maxTop: 20,
    pattern: 'bottom',
    missingCount: 1,
    walls: 8,
  },
  6: {
    rowCount: 2,
    minBottom: 1,
    maxBottom: 9,
    maxTop: 100,
    unit: 10,
    pattern: 'any',
    missingCount: 1,
    walls: 8,
  },
  7: {
    rowCount: 3,
    minBottom: 0,
    maxBottom: 5,
    maxTop: 20,
    pattern: 'buildUp',
    missingCount: 3,
    walls: 6,
  },
  3: {
    rowCount: 3,
    minBottom: 0,
    maxBottom: 10,
    maxTop: 30,
    pattern: 'any',
    missingCount: 1,
    walls: 6,
  },
  4: {
    rowCount: 3,
    minBottom: 0,
    maxBottom: 10,
    maxTop: 30,
    pattern: 'mixed',
    missingCount: 2,
    walls: 5,
  },
  8: {
    rowCount: 3,
    minBottom: 2,
    maxBottom: 30,
    maxTop: 100,
    pattern: 'mixed',
    missingCount: 2,
    minSubtractions: 2,
    walls: 5,
  },
  9: {
    rowCount: 4,
    minBottom: 0,
    maxBottom: 5,
    maxTop: 40,
    pattern: 'buildUp',
    missingCount: 6,
    walls: 4,
  },
  10: {
    rowCount: 4,
    minBottom: 0,
    maxBottom: 6,
    maxTop: 50,
    pattern: 'mixed',
    missingCount: 3,
    minSubtractions: 2,
    walls: 4,
  },
  11: {
    rowCount: 4,
    minBottom: 1,
    maxBottom: 15,
    maxTop: 100,
    pattern: 'mixed',
    missingCount: 3,
    minSubtractions: 2,
    bottomDepth: 2,
    walls: 4,
  },
  12: {
    kind: 'twins',
    rowCount: 2,
    minBottom: 1,
    maxBottom: 5,
    maxTop: 20,
    pattern: 'bottom',
    missingCount: 2,
    walls: 8,
    plan: [{}, {}, {}, ...Array.from({ length: 5 }, () => ({ minBottom: 4, maxBottom: 10 }))],
  },
  13: {
    rowCount: 3,
    minBottom: 1,
    maxBottom: 6,
    maxTop: 100,
    unit: 10,
    pattern: 'any',
    missingCount: 1,
    walls: 6,
    plan: [{}, {}, ...Array.from({ length: 4 }, () => ({ missingCount: 2 }))],
  },
  14: {
    rowCount: 3,
    minBottom: 1,
    maxBottom: 7,
    maxTop: 100,
    exactTop: 100,
    unit: 10,
    pattern: 'down',
    missingCount: 2,
    minSubtractions: 2,
    walls: 5,
    plan: [
      {},
      {},
      { unit: 5, maxBottom: 14 },
      { unit: 5, maxBottom: 14, missingCount: 3, minSubtractions: 3 },
      { unit: 5, maxBottom: 14, missingCount: 3, minSubtractions: 3 },
    ],
  },
  15: {
    kind: 'wrong',
    rowCount: 3,
    minBottom: 1,
    maxBottom: 6,
    maxTop: 40,
    pattern: 'any',
    missingCount: 1,
    walls: 6,
    plan: [{}, {}, {}, ...Array.from({ length: 3 }, () => ({ minBottom: 2, maxBottom: 12 }))],
  },
  16: {
    kind: 'order',
    rowCount: 3,
    minBottom: 1,
    maxBottom: 9,
    maxTop: 60,
    pattern: 'top',
    missingCount: 0,
    walls: 5,
    plan: [
      { maxBottom: 6 },
      {},
      {},
      { rowCount: 4, maxBottom: 7 },
      { rowCount: 4, maxBottom: 7, swaps: 2 },
    ],
  },
  17: {
    times: true,
    rowCount: 2,
    minBottom: 2,
    maxBottom: 10,
    maxTop: 100,
    pattern: 'any',
    missingCount: 1,
    walls: 8,
    plan: [
      { maxBottom: 5, pattern: 'top' },
      { maxBottom: 5, pattern: 'top' },
      { maxBottom: 5, pattern: 'bottom' },
      { pattern: 'top' },
      { pattern: 'bottom' },
      {},
      { minBottom: 3 },
      { minBottom: 3 },
    ],
  },
  18: {
    times: true,
    rowCount: 3,
    minBottom: 1,
    maxBottom: 5,
    maxTop: 100,
    pattern: 'mixed',
    missingCount: 2,
    walls: 5,
    plan: [
      { pattern: 'buildUp', missingCount: 3 },
      { pattern: 'any', missingCount: 1 },
      {},
      {},
      { minSubtractions: 2 },
    ],
  },
  19: {
    rowCount: 5,
    minBottom: 1,
    maxBottom: 6,
    maxTop: 100,
    pattern: 'mixed',
    missingCount: 4,
    minSubtractions: 2,
    minAdditions: 1,
    walls: 4,
    plan: [{ maxBottom: 4, missingCount: 3, minSubtractions: 1 }, { maxBottom: 5 }, {}, {}],
  },
  20: {
    rowCount: 5,
    minBottom: 1,
    maxBottom: 6,
    maxTop: 100,
    pattern: 'mixed',
    missingCount: 4,
    minSubtractions: 2,
    minAdditions: 1,
    walls: 5,
    plan: [
      {
        kind: 'twins',
        rowCount: 3,
        minBottom: 3,
        maxBottom: 12,
        pattern: 'bottom',
        missingCount: 3,
        minSubtractions: 0,
        minAdditions: 0,
      },
      { kind: 'wrong', rowCount: 3, minBottom: 3, maxBottom: 20, pattern: 'any', missingCount: 1 },
      { kind: 'order', rowCount: 4, maxBottom: 8, pattern: 'top', missingCount: 0 },
      {
        times: true,
        rowCount: 3,
        maxBottom: 5,
        missingCount: 2,
        minSubtractions: 1,
        minAdditions: 0,
      },
      {},
    ],
  },
};
export function wallsFor(level: WallLevel): number {
  return RULES[level].walls;
}
const MAX_ATTEMPTS = 2000;

export function brickKey(brick: BrickId): string {
  return `${brick.row}-${brick.col}`;
}
export function sameBrick(a: BrickId, b: BrickId): boolean {
  return a.row === b.row && a.col === b.col;
}
export function isMissing(wall: Wall, brick: BrickId): boolean {
  return wall.missing.some((missing) => sameBrick(missing, brick));
}
export function valueOf(wall: Wall, brick: BrickId): number {
  return wall.rows[brick.row]![brick.col]!;
}
/** The two bricks a brick rests on, or undefined for the bottom row. */
export function children(brick: BrickId): readonly [BrickId, BrickId] | undefined {
  return brick.row === 0
    ? undefined
    : [
        { row: brick.row - 1, col: brick.col },
        { row: brick.row - 1, col: brick.col + 1 },
      ];
}
/** The brick resting on this brick together with its neighbour, or undefined for the top. */
export function parentOf(
  wall: Wall,
  brick: BrickId,
): { parent: BrickId; sibling: BrickId } | undefined {
  const rowAbove = wall.rows[brick.row + 1];
  if (!rowAbove) return undefined;
  const candidates = [
    {
      parent: { row: brick.row + 1, col: brick.col },
      sibling: { row: brick.row, col: brick.col + 1 },
    },
    {
      parent: { row: brick.row + 1, col: brick.col - 1 },
      sibling: { row: brick.row, col: brick.col - 1 },
    },
  ];
  return candidates.find(({ parent }) => parent.col >= 0 && parent.col < rowAbove.length);
}
/** Every brick resting on this brick, each with the neighbour it shares, right-hand one first. */
export function parentsOf(
  wall: Wall,
  brick: BrickId,
): readonly { parent: BrickId; sibling: BrickId }[] {
  const rowAbove = wall.rows[brick.row + 1];
  if (!rowAbove) return [];
  return [
    {
      parent: { row: brick.row + 1, col: brick.col },
      sibling: { row: brick.row, col: brick.col + 1 },
    },
    {
      parent: { row: brick.row + 1, col: brick.col - 1 },
      sibling: { row: brick.row, col: brick.col - 1 },
    },
  ].filter(({ parent }) => parent.col >= 0 && parent.col < rowAbove.length);
}
/** Every row over these bottom bricks. */
export function buildRows(bottom: readonly number[], times = false): number[][] {
  const rows: number[][] = [[...bottom]];
  while (rows[rows.length - 1]!.length > 1) {
    const below = rows[rows.length - 1]!;
    rows.push(
      below.slice(1).map((value, index) => (times ? below[index]! * value : below[index]! + value)),
    );
  }
  return rows;
}
export function allBricks(wall: Wall): readonly BrickId[] {
  return wall.rows.flatMap((row, rowIndex) => row.map((_, col) => ({ row: rowIndex, col })));
}
/** What a wall tells the child besides its numbers. */
export type WallRule = Pick<Wall, 'times' | 'twins'>;
/**
 * Fill unknown bricks by propagating the wall rule until nothing changes.
 * Returns the full wall values if every brick is determined, otherwise undefined.
 */
export function solve(
  rows: readonly (readonly number[])[],
  missing: readonly BrickId[],
  { times = false, twins }: WallRule = {},
): readonly (readonly number[])[] | undefined {
  const known: (number | undefined)[][] = rows.map((row, rowIndex) =>
    row.map((value, col) =>
      missing.some((m) => m.row === rowIndex && m.col === col) ? undefined : value,
    ),
  );
  const up = (a: number, b: number) => (times ? a * b : a + b);
  const down = (top: number, one: number) => (times ? top / one : top - one);
  let changed = true;
  while (changed) {
    changed = false;
    for (let row = 1; row < known.length; row++)
      for (let col = 0; col < known[row]!.length; col++) {
        const top = known[row]![col];
        const left = known[row - 1]![col];
        const right = known[row - 1]![col + 1];
        if (top === undefined && left !== undefined && right !== undefined) {
          known[row]![col] = up(left, right);
          changed = true;
        } else if (left === undefined && top !== undefined && right !== undefined) {
          known[row - 1]![col] = down(top, right);
          changed = true;
        } else if (right === undefined && top !== undefined && left !== undefined) {
          known[row - 1]![col + 1] = down(top, left);
          changed = true;
        }
      }
    if (!twins) continue;
    const [left, right] = twins.map((twin) => known[twin.row]![twin.col]);
    const top = known[twins[0].row + 1]![twins[0].col];
    const both = left ?? right ?? (top === undefined ? undefined : top / 2);
    if (both === undefined || (left !== undefined && right !== undefined)) continue;
    for (const twin of twins) known[twin.row]![twin.col] = both;
    changed = true;
  }
  return known.every((row) => row.every((value) => value !== undefined))
    ? known.map((row) => row.map((value) => value!))
    : undefined;
}
export function isSolvable(wall: Wall): boolean {
  return solve(wall.rows, wall.missing, wall) !== undefined;
}

/* What each kind of wall adds */
export function kindOf(wall: Wall): WallKind {
  if (wall.twins) return 'twins';
  if (wall.wrong !== undefined) return 'wrong';
  return wall.start ? 'order' : 'gaps';
}
/** The other twin of a brick, if it has one. */
export function twinOf(wall: Wall, brick: BrickId): BrickId | undefined {
  if (!wall.twins?.some((twin) => sameBrick(twin, brick))) return undefined;
  return wall.twins.find((twin) => !sameBrick(twin, brick));
}
/** A brick, and its twin when it has one: they are picked, typed and laid together. */
export function withTwin(wall: Wall, brick: BrickId): readonly BrickId[] {
  const twin = twinOf(wall, brick);
  return twin ? [brick, twin] : [brick];
}
/** What the child can tap: the gaps, every brick (one is wrong), or the loose bottom bricks. */
export type Taps = 'gaps' | 'all' | 'bottom';
export function tapsOf(wall: Wall, found: boolean): Taps {
  const kind = kindOf(wall);
  return kind === 'order' ? 'bottom' : kind === 'wrong' && !found ? 'all' : 'gaps';
}
/** Whether a brick can be tapped; `gap` says that it is still empty. */
export function canTap(taps: Taps, brick: BrickId, gap: boolean): boolean {
  return taps === 'all' || (taps === 'bottom' ? brick.row === 0 : gap);
}
/**
 * The wall as it stands on the meadow right now: with the troll's number on the wrong brick
 * until it is found, and with the sums over the loose bricks as they lie.
 */
export function wallOnShow(wall: Wall, found: boolean, order: readonly number[]): Wall {
  const taps = tapsOf(wall, found);
  if (taps === 'bottom') return { ...wall, rows: buildRows(order), missing: [] };
  if (taps === 'gaps') return wall;
  return {
    ...wall,
    missing: [],
    rows: wall.rows.map((row, rowIndex) =>
      row.map((value, col) =>
        sameBrick(wall.missing[0]!, { row: rowIndex, col }) ? wall.wrong! : value,
      ),
    ),
  };
}
/** Answers a child gives on a wall, for the first-try count: twins are one, a wrong brick two. */
export function answersIn(wall: Wall): number {
  switch (kindOf(wall)) {
    case 'gaps':
      return wall.missing.length;
    case 'twins':
      return wall.missing.length - 1;
    case 'wrong':
      return 2;
    case 'order':
      return 1;
  }
}
/** The number on the top brick over these bottom bricks. */
export function topOf(bottom: readonly number[]): number {
  return buildRows(bottom).at(-1)![0]!;
}
export function swapped(order: readonly number[], a: number, b: number): readonly number[] {
  return order.map((value, index) => (index === a ? order[b]! : index === b ? order[a]! : value));
}
/** The fewest swaps that bring the wanted number to the top. Any order that shows it counts. */
export function fewestSwaps(order: readonly number[], wish: number): number | undefined {
  let reached: readonly (readonly number[])[] = [order];
  const seen = new Set([order.join()]);
  for (let swaps = 0; reached.length; swaps++) {
    if (reached.some((one) => topOf(one) === wish)) return swaps;
    const next: (readonly number[])[] = [];
    for (const one of reached)
      for (let a = 0; a < one.length; a++)
        for (let b = a + 1; b < one.length; b++) {
          const other = swapped(one, a, b);
          if (seen.has(other.join())) continue;
          seen.add(other.join());
          next.push(other);
        }
    reached = next;
  }
  return undefined;
}
export interface Deduction {
  /** Take-away (or sharing) steps: bricks found from the brick above and its neighbour. */
  readonly subtractions: number;
  /** The latest step at which a hidden bottom brick can be found (1 = straight away). */
  readonly bottomDepth: number;
}
/**
 * How a child would work the wall out, one step at a time: every brick that can be found from
 * what is visible is found in the same step. Returns undefined when the wall can't be solved.
 */
export function deduce(wall: Wall): Deduction | undefined {
  let filled: BrickId[] = [];
  let subtractions = 0;
  let bottomDepth = 0;
  for (let step = 1; filled.length < wall.missing.length; step++) {
    const found = wall.missing.filter(
      (brick) => !filled.some((f) => sameBrick(f, brick)) && canWorkOut(wall, brick, filled),
    );
    if (!found.length) return undefined;
    for (const brick of found) {
      if (routeFor(wall, brick, filled)?.kind === 'complete') subtractions++;
      if (brick.row === 0) bottomDepth = step;
    }
    filled = [...filled, ...found];
  }
  return { subtractions, bottomDepth };
}
function deepEnough(rules: LevelRules, wall: Wall): boolean {
  if (!rules.minSubtractions && !rules.bottomDepth && !rules.minAdditions) return true;
  const deduction = deduce(wall);
  return (
    !!deduction &&
    deduction.subtractions >= (rules.minSubtractions ?? 0) &&
    wall.missing.length - deduction.subtractions >= (rules.minAdditions ?? 0) &&
    deduction.bottomDepth >= (rules.bottomDepth ?? 0)
  );
}
function randomInt(random: Random, min: number, max: number): number {
  return min + Math.floor(random() * (max - min + 1));
}
function pick<T>(random: Random, items: readonly T[]): T {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))]!;
}
/** A level's rules, or those of one wall of its run. */
export function rulesFor(level: WallLevel, step?: number): LevelRules {
  const rules = RULES[level];
  if (step === undefined || !rules.plan) return rules;
  return { ...rules, ...rules.plan[step % rules.plan.length] };
}
export function rulesOf(wall: Wall): LevelRules {
  return rulesFor(wall.level, wall.step ?? 0);
}
function shuffled<T>(random: Random, items: readonly T[]): readonly T[] {
  const left = [...items];
  return items.map(() => left.splice(randomInt(random, 0, left.length - 1), 1)[0]!);
}
function chooseMissing(
  rules: LevelRules,
  rows: readonly (readonly number[])[],
  random: Random,
): BrickId[] {
  const bricks = rows.flatMap((row, rowIndex) => row.map((_, col) => ({ row: rowIndex, col })));
  switch (rules.pattern) {
    case 'top':
      return [{ row: rows.length - 1, col: 0 }];
    case 'bottom':
      return [{ row: 0, col: randomInt(random, 0, rows[0]!.length - 1) }];
    case 'buildUp':
      return bricks.filter((brick) => brick.row > 0);
    case 'any':
      return shuffled(random, bricks).slice(0, rules.missingCount);
    case 'down':
      return shuffled(
        random,
        bricks.filter((brick) => brick.row < rows.length - 1),
      ).slice(0, rules.missingCount);
    case 'mixed': {
      const chosen = [
        pick(
          random,
          bricks.filter((brick) => brick.row === 0),
        ),
      ];
      while (chosen.length < rules.missingCount) {
        const other = pick(
          random,
          bricks.filter((brick) => !chosen.some((taken) => sameBrick(taken, brick))),
        );
        chosen.push(other);
      }
      return chosen;
    }
  }
}
/** A wall of numbers that fits the level, or undefined when this roll breaks a rule. */
function rollRows(rules: LevelRules, random: Random): number[][] | undefined {
  const scale = rules.unit ?? 1;
  const bottom = Array.from(
    { length: rules.rowCount },
    () => randomInt(random, rules.minBottom, rules.maxBottom) * scale,
  );
  if (rules.exactTop !== undefined) {
    // An outer brick counts once in the top: let the last one make up the rest.
    const last = rules.exactTop - topOf([...bottom.slice(0, -1), 0]);
    if (last < rules.minBottom * scale || last > rules.maxBottom * scale) return undefined;
    bottom[bottom.length - 1] = last;
    // Fives are what is new in a wall of fives: not one of tens again.
    if (scale === 5 && bottom.every((value) => value % 10 === 0)) return undefined;
  }
  if (
    bottom.filter((value) => value === 0).length > 1 ||
    (!rules.kind && bottom.every((value) => value < 2 * scale))
  )
    return undefined;
  const rows = buildRows(bottom, rules.times);
  if (rules.times && rows.length > 2) {
    // A 1 in the middle only repeats its neighbours, and past ten the tables end.
    if (bottom.slice(1, -1).includes(1) || bottom.filter((value) => value === 1).length > 1)
      return undefined;
    const between = rows.slice(1, -1).flat();
    if (between.some((value) => value > TABLES_TO)) return undefined;
  }
  return rows[rows.length - 1]![0]! > rules.maxTop ? undefined : rows;
}
/** How far off the troll's number is: near enough that the bricks have to be worked out. */
const SLIPS = [-10, -3, -2, -1, 1, 2, 3, 10];
/** One roll of a wall; `like` keeps the gaps (and the twins) of a wall the child missed. */
function rollWall(level: WallLevel, step: number, random: Random, like?: Wall): Wall | undefined {
  const rules = rulesFor(level, step);
  const base = { level, step, ...(rules.times ? { times: true } : {}) };
  const rows = rollRows(rules, random);
  if (!rows) return undefined;
  if (rules.kind === 'twins') return rollTwins(rules, base, rows[0]!, random, like);
  if (rules.kind === 'order') {
    const bricks = rows[0]!;
    if (new Set(bricks).size < bricks.length) return undefined;
    const start = shuffled(random, bricks);
    const swaps = fewestSwaps(start, topOf(bricks));
    return swaps === (rules.swaps ?? 1) ? { ...base, rows, missing: [], start } : undefined;
  }
  const missing = like?.missing ?? chooseMissing(rules, rows, random);
  const wall: Wall = { ...base, rows, missing };
  if (rules.kind === 'wrong') {
    const wrong = valueOf(wall, missing[0]!) + pick(random, SLIPS);
    return wrong > 0 ? { ...wall, wrong } : undefined;
  }
  return isSolvable(wall) && (like || deepEnough(rules, wall)) ? wall : undefined;
}
function rollTwins(
  rules: LevelRules,
  base: Pick<Wall, 'level' | 'step'>,
  rolled: readonly number[],
  random: Random,
  like?: Wall,
): Wall | undefined {
  const col = like?.twins?.[0].col ?? randomInt(random, 0, rules.rowCount - 2);
  const bottom = rolled.map((value, index) => (index === col + 1 ? rolled[col]! : value));
  // Three of the same would hide which two are the twins.
  if (bottom.filter((value) => value === rolled[col]).length > 2) return undefined;
  const rows = buildRows(bottom);
  if (rows.at(-1)![0]! > rules.maxTop) return undefined;
  const twins = [
    { row: 0, col },
    { row: 0, col: col + 1 },
  ] as const;
  // In a bigger wall the brick beside them is gone too: only being twins gives a way in.
  const beside = rules.rowCount === 2 ? [] : [{ row: 0, col: col ? 0 : 2 }];
  return { ...base, rows, missing: like?.missing ?? [...twins, ...beside], twins };
}
/** Deterministic for a given random source; always returns a uniquely solvable wall. */
export function generateWall(level: WallLevel, random: Random = Math.random, step = 0): Wall {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const wall = rollWall(level, step, random);
    if (wall) return wall;
  }
  // Every level has plenty of valid walls; this fallback keeps the type honest.
  const { rowCount, times } = rulesFor(level, step);
  const rows = buildRows([3, 2, 1, 2, 1].slice(0, rowCount), times);
  const missing = [{ row: rows.length - 1, col: 0 }];
  return { level, step, rows, missing, ...(times ? { times } : {}) };
}
/**
 * A fix-up wall: the same bricks hidden as in `missed`, so the child meets the same puzzle
 * again, but with new numbers. Which bricks can be worked out, and in which order, depends only
 * on where the gaps are, so the new wall needs the same steps as the one the child got wrong.
 */
export function fixUpWall(missed: Wall, random: Random = Math.random): Wall {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const wall = rollWall(missed.level, missed.step ?? 0, random, missed);
    if (wall && numbersOf(wall) !== numbersOf(missed)) return wall;
  }
  return missed;
}
/** The numbers a wall is built on, whatever order loose bricks lie in. */
function numbersOf(wall: Wall): string {
  const bottom = wall.rows[0]!;
  return (wall.start ? [...bottom].sort((a, b) => a - b) : bottom).join();
}
/**
 * The wall to bring back at the end of a run: the one the child missed most often (the earlier
 * one on a tie), or undefined after a run without mistakes. `misses` counts misses per wall.
 */
export function wallToFixUp(walls: readonly Wall[], misses: readonly number[]): Wall | undefined {
  let worst: number | undefined;
  misses.forEach((count, index) => {
    if (count > 0 && walls[index] && (worst === undefined || count > misses[worst]!)) worst = index;
  });
  return worst === undefined ? undefined : walls[worst];
}
/** The walls of a run: no numbers twice in a row, and none twice at all while there are others. */
export function generateWorld(level: WallLevel, random: Random = Math.random): readonly Wall[] {
  const walls: Wall[] = [];
  for (let tries = 0; walls.length < wallsFor(level); tries++) {
    const wall = generateWall(level, random, walls.length);
    const earlier = tries < 200 ? walls : walls.slice(-1);
    if (earlier.some((one) => numbersOf(one) === numbersOf(wall))) continue;
    walls.push(wall);
  }
  return walls;
}
export type Hint =
  | { readonly kind: 'add'; readonly left: number; readonly right: number }
  | { readonly kind: 'complete'; readonly known: number; readonly target: number }
  | { readonly kind: 'fillOther' }
  /** The child added the brick above and its neighbour instead of taking one from the other. */
  | { readonly kind: 'addedInstead'; readonly known: number; readonly target: number }
  /** The child took one brick below from the other instead of adding them. */
  | { readonly kind: 'tookAway'; readonly left: number; readonly right: number }
  /** Times walls: multiply the two below, or share the one above. */
  | { readonly kind: 'multiply'; readonly left: number; readonly right: number }
  | { readonly kind: 'share'; readonly known: number; readonly target: number }
  /** The child added in a times wall, or took away where it shares. */
  | { readonly kind: 'addedFactors'; readonly left: number; readonly right: number }
  | { readonly kind: 'tookFactor'; readonly known: number; readonly target: number }
  /** Twins: the same number twice. */
  | { readonly kind: 'twins'; readonly target: number }
  /** The child gave one twin what both have together. */
  | { readonly kind: 'bothTwins'; readonly target: number }
  /** One brick is wrong, and it is not the one the child tapped. */
  | { readonly kind: 'fits' }
  /** Three bricks that do not go together; it does not say which of them is wrong. */
  | {
      readonly kind: 'broken';
      readonly left: number;
      readonly right: number;
      readonly above: number;
      readonly parent: BrickId;
    }
  /** Loose bricks: those in the middle count more than once. */
  | { readonly kind: 'middle'; readonly bricks: number };
/**
 * Reads a wrong answer for a known slip: on a brick found by taking away (12 + ? = 22), 34 means
 * the child added 12 and 22; on a brick found by adding (5 + 3), 2 means they took 3 from 5.
 * The hint it returns names the rule and the bricks again, never the brick's value.
 */
export function slipFor(
  wall: Wall,
  brick: BrickId,
  filled: readonly BrickId[],
  answer: number,
): Hint | undefined {
  const hint = hintFor(wall, brick, filled);
  if (hint.kind === 'twins' && answer === hint.target)
    return { kind: 'bothTwins', target: hint.target };
  if (
    hint.kind === 'multiply' &&
    answer === hint.left + hint.right &&
    answer !== hint.left * hint.right
  )
    return { kind: 'addedFactors', left: hint.left, right: hint.right };
  if (
    hint.kind === 'share' &&
    answer === hint.target - hint.known &&
    answer !== hint.target / hint.known
  )
    return { kind: 'tookFactor', known: hint.known, target: hint.target };
  if (hint.kind === 'complete' && answer === hint.known + hint.target)
    return { kind: 'addedInstead', known: hint.known, target: hint.target };
  if (
    hint.kind === 'add' &&
    answer === Math.abs(hint.left - hint.right) &&
    answer !== hint.left + hint.right
  )
    return { kind: 'tookAway', left: hint.left, right: hint.right };
  return undefined;
}
/**
 * Explain how to find one brick from the bricks that are currently visible. A hint names the
 * rule and the two bricks it uses, never the brick's own value: the child does the maths.
 * `filled` lists missing bricks the player has already solved.
 */
export function hintFor(wall: Wall, brick: BrickId, filled: readonly BrickId[]): Hint {
  const route = routeFor(wall, brick, filled);
  if (!route) return { kind: 'fillOther' };
  if (route.kind === 'twins') return { kind: 'twins', target: valueOf(wall, route.parent) };
  if (route.kind === 'add')
    return {
      kind: wall.times ? 'multiply' : 'add',
      left: valueOf(wall, route.below[0]),
      right: valueOf(wall, route.below[1]),
    };
  return {
    kind: wall.times ? 'share' : 'complete',
    known: valueOf(wall, route.sibling),
    target: valueOf(wall, route.parent),
  };
}
/**
 * The first three bricks, from the bottom up, that do not go together while the wrong brick
 * stands. The help names the three; which one of them is wrong is the child's to find.
 */
export function brokenHint(wall: Wall): Hint {
  const { rows } = wallOnShow(wall, false, []);
  for (let row = 1; row < rows.length; row++)
    for (let col = 0; col < rows[row]!.length; col++) {
      const left = rows[row - 1]![col]!;
      const right = rows[row - 1]![col + 1]!;
      const above = rows[row]![col]!;
      if (left + right !== above)
        return { kind: 'broken', left, right, above, parent: { row, col } };
    }
  return { kind: 'fits' };
}
/** The bricks a brick can be found from: the two below it, or a brick above and its neighbour. */
export type Route =
  | { readonly kind: 'add'; readonly below: readonly [BrickId, BrickId] }
  | { readonly kind: 'complete'; readonly parent: BrickId; readonly sibling: BrickId }
  | { readonly kind: 'twins'; readonly parent: BrickId };
/**
 * How to find a brick from what is on show, or undefined while it still needs a neighbour. A
 * bottom brick in the middle carries two bricks; either one can give it away.
 */
export function routeFor(
  wall: Wall,
  brick: BrickId,
  filled: readonly BrickId[],
): Route | undefined {
  const visible = (id: BrickId) => !isMissing(wall, id) || filled.some((f) => sameBrick(f, id));
  const below = children(brick);
  if (below && visible(below[0]) && visible(below[1])) return { kind: 'add', below };
  if (twinOf(wall, brick)) {
    const parent = { row: brick.row + 1, col: wall.twins![0].col };
    if (visible(parent)) return { kind: 'twins', parent };
  }
  const above = parentsOf(wall, brick).find(
    ({ parent, sibling }) => visible(parent) && visible(sibling),
  );
  return above && { kind: 'complete', ...above };
}
/** Missing bricks in the order a child would naturally fill them: bottom row first. */
export function fillOrder(wall: Wall): readonly BrickId[] {
  return [...wall.missing].sort((a, b) => a.row - b.row || a.col - b.col);
}
/** Whether the bricks on show (and those already filled) are enough to find this brick now. */
export function canWorkOut(wall: Wall, brick: BrickId, filled: readonly BrickId[]): boolean {
  return hintFor(wall, brick, filled).kind !== 'fillOther';
}
/**
 * The brick to light up next: the first open brick, bottom row first, that can be worked out
 * from what is on show. A brick that still needs a neighbour is never picked for the child.
 */
export function nextBrick(wall: Wall, filled: readonly BrickId[]): BrickId | undefined {
  return fillOrder(wall).find(
    (brick) => !filled.some((f) => sameBrick(f, brick)) && canWorkOut(wall, brick, filled),
  );
}
/**
 * Where a wall starts. On the levels that hide bricks above and below, finding a brick to begin
 * with is part of the puzzle, so nothing is picked; elsewhere the first brick lights up.
 */
export function firstBrick(wall: Wall): BrickId | undefined {
  return tapsOf(wall, false) !== 'gaps' || findsStart(wall) ? undefined : nextBrick(wall, []);
}
/** Whether finding the first brick to work out is part of this wall's puzzle. */
export function findsStart(wall: Wall): boolean {
  const { pattern } = rulesOf(wall);
  return pattern === 'mixed' || pattern === 'down';
}
export function seededRandom(seed: number): Random {
  let state = seed >>> 0 || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/* Game pacing and rewards */
/** Seconds the troll takes to reach a wall with one missing brick, per pace. */
const TROLL_BASE: Readonly<Record<Exclude<Pace, 'relaxed'>, number>> = {
  slow: 60,
  steady: 40,
  quick: 20,
};
export const DUST_EVERY = 3;
export const MAX_DUST = 3;
export const FREEZE_MS = 8000;
/** Head-butts the wall survives before it tumbles and has to be rebuilt. */
export const MAX_HEARTS = 3;
/** How long the troll stays stunned after a head-butt while he staggers back to the road's start. */
export const STAGGER_MS = 1400;
/** Seconds until the troll reaches the wall, or undefined when nobody is coming. */
export function trollSeconds(pace: Pace, missingCount: number): number | undefined {
  if (pace === 'relaxed') return undefined;
  const base = TROLL_BASE[pace];
  return base + (missingCount - 1) * base * 0.5;
}
/**
 * How much work a wall is, counted in gaps, so the troll gives a long puzzle the time it needs:
 * a wall of five rows has to be read first, a wrong brick means checking every three bricks,
 * and loose bricks are tried in more than one place.
 */
export function effortOf(wall: Wall): number {
  switch (kindOf(wall)) {
    case 'twins':
      return wall.missing.length - 1;
    case 'wrong':
      return 3;
    case 'order':
      return wall.rows.length;
    case 'gaps':
      return wall.missing.length + (wall.rows.length > (wall.times ? 2 : 4) ? 1 : 0);
  }
}
export interface WallOutcome {
  readonly misses: number;
  /** Troll progress (0..1) when the wall was finished; ignored when untimed. */
  readonly trollProgress?: number;
}
/** 1 gem for building, +1 for no misses, +1 for beating the troll to the halfway mark. */
export function gemsFor(outcome: WallOutcome): number {
  let gems = 1;
  if (outcome.misses === 0) gems++;
  if (outcome.trollProgress !== undefined && outcome.trollProgress < 0.5) gems++;
  return gems;
}
export function isFast(outcome: WallOutcome): boolean {
  return outcome.trollProgress !== undefined && outcome.trollProgress < 0.5;
}
export function maxGems(timed: boolean, walls = WALLS_PER_WORLD): number {
  return walls * (timed ? 3 : 2);
}
export function ratingFor(gems: number, timed: boolean, walls = WALLS_PER_WORLD): Rating {
  const ratio = gems / maxGems(timed, walls);
  return ratio >= 0.8 ? 3 : ratio >= 0.5 ? 2 : 1;
}
