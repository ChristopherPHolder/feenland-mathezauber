import { BrickId, Hint, parentOf, routeFor, sameBrick, Taps, Wall, withTwin } from './number-wall';

/** A sign in the mortar, between a brick and the one to its right. */
export interface WallSign extends BrickId {
  readonly text: string;
  /** Twins' equals sign; every other sign says what to do with the two bricks. */
  readonly equal?: boolean;
}

/** What a wall shows besides its numbers. The 3D castle and the flat scene draw the same marks. */
export interface WallMarks {
  /** What can be tapped: the gaps, every brick (one is wrong) or the loose bottom bricks. */
  readonly taps: Taps;
  /** A times wall is blue. */
  readonly times: boolean;
  /** Bricks that wear a bow, because they hold the same number. */
  readonly twins: readonly BrickId[];
  /** The brick the child is working on, and its twin. */
  readonly picked: readonly BrickId[];
  /** Bricks that shake after a wrong answer. */
  readonly shaking: readonly BrickId[];
  /** Bricks that help to find the picked one. */
  readonly lit: readonly BrickId[];
  readonly signs: readonly WallSign[];
  /** The top brick is always the same number and wears a crown. */
  readonly crown: boolean;
  /** The number wanted at the top, on a sign over the wall. */
  readonly wish: number | undefined;
}

export interface MarksInput {
  readonly wall: Wall;
  readonly taps: Taps;
  readonly filled: readonly BrickId[];
  readonly selected: BrickId | undefined;
  /** The left brick of the pair to add, when the selected brick can be worked out. */
  readonly pair: BrickId | undefined;
  /** The brick the last wrong answer was about. */
  readonly missed: BrickId | undefined;
  /** The help on screen, if there is any. */
  readonly hint: Hint | undefined;
  readonly crown: boolean;
  readonly timesSign: string;
}

export function marksFor(input: MarksInput): WallMarks {
  const { wall, taps, filled, selected, pair, missed, hint, timesSign } = input;
  const right = ({ row, col }: BrickId): BrickId => ({ row, col: col + 1 });
  const signs: WallSign[] = [];
  // Times signs are always there, so a child sees at once that this wall has another rule.
  if (wall.times)
    wall.rows.forEach((bricks, row) =>
      bricks.slice(1).forEach((_, col) => signs.push({ row, col, text: timesSign })),
    );
  else if (pair) signs.push({ ...pair, text: '+' });
  if (wall.twins) signs.push({ ...wall.twins[0], text: '=', equal: true });
  let lit = pair ? [pair, right(pair)] : [];
  if (hint?.kind === 'broken') {
    const left = { row: hint.parent.row - 1, col: hint.parent.col };
    lit = [hint.parent, left, right(left)];
    signs.push({ ...left, text: '+' });
  } else if (hint?.kind === 'middle')
    lit = wall.rows[0]!.map((_, col) => ({ row: 0, col })).slice(1, -1);
  else if (selected && taps === 'gaps') {
    const route = routeFor(wall, selected, filled);
    // A pair to add is lit by itself; twins, and sharing, come from the brick above.
    if (route?.kind === 'twins') lit = [route.parent];
    else if (route?.kind === 'complete' && wall.times) lit = [...lit, route.parent];
  }
  return {
    taps,
    times: !!wall.times,
    twins: wall.twins ?? [],
    picked: selected ? withTwin(wall, selected) : [],
    shaking: missed ? withTwin(wall, missed) : [],
    lit,
    signs,
    crown: input.crown,
    wish: wall.start ? wall.rows.at(-1)![0] : undefined,
  };
}
export function hasBrick(list: readonly BrickId[], brick: BrickId): boolean {
  return list.some((one) => sameBrick(one, brick));
}

/**
 * Everything the 3D castle needs to draw one moment of the game. The page owns the game; the
 * world only draws this. Counters (`placed`, `misses`, `bonks`, `casts`) go up once per event so
 * the world can play each burst exactly once.
 */
export interface WallFrame {
  /** Undefined before the first wall. */
  readonly marks: WallMarks | undefined;
  /** The two places in the bottom row whose bricks changed last, and how often any did. */
  readonly swap: readonly [number, number] | undefined;
  readonly swaps: number;
  /** Goes up whenever a wall goes up, new or rebuilt: the world restacks its bricks. */
  readonly build: number;
  /** Brick values from the bottom row up, as they stand: with a wrong or a loose brick's number. */
  readonly rows: readonly (readonly number[])[];
  readonly missing: readonly BrickId[];
  readonly filled: readonly BrickId[];
  readonly golden: readonly BrickId[];
  readonly selected: BrickId | undefined;
  /** The left brick of the two that make (or complete) the selected brick. */
  readonly pair: BrickId | undefined;
  /** Digits typed so far, shown on the glowing brick. */
  readonly entry: string;
  readonly hinting: boolean;
  readonly combo: boolean;
  readonly built: boolean;
  readonly crumbled: boolean;
  readonly wallsDone: number;
  readonly total: number;
  /** How far down the road the troll is (0..1); undefined when nobody is coming (Cozy). */
  readonly troll: number | undefined;
  readonly trollAsleep: boolean;
  readonly trollBump: boolean;
  readonly cracks: number;
  readonly justFilled: BrickId | undefined;
  readonly placed: number;
  readonly misses: number;
  readonly bonks: number;
  readonly casts: number;
}

/**
 * Where a brick sits in the scene, as percentages of the scene box (its centre and size), so
 * the page can lay a real button over every open brick.
 */
export interface BrickRect {
  readonly build: number;
  readonly row: number;
  readonly col: number;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** The event the world fires on its host whenever the bricks move on screen. */
export const BRICKS_EVENT = 'wallbricks';

/**
 * The left brick of the pair to add for `selected`: the pair that can give it away now (below
 * it, or beside it under a parent), else the pair it will come from once its neighbours fill.
 */
export function pairFor(
  wall: Wall,
  selected: BrickId | undefined,
  filled: readonly BrickId[] = [],
): BrickId | undefined {
  if (!selected) return undefined;
  const route = routeFor(wall, selected, filled);
  if (route?.kind === 'twins') return undefined;
  if (route?.kind === 'complete')
    return { row: selected.row, col: Math.min(selected.col, route.sibling.col) };
  if (route || selected.row > 0) return { row: selected.row - 1, col: selected.col };
  const above = parentOf(wall, selected);
  return above && { row: 0, col: Math.min(selected.col, above.sibling.col) };
}
