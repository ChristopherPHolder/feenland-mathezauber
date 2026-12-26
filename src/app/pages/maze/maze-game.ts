import { pick, type Random, randomInt, shuffle } from '../../core/random';
import {
  facing,
  type Gate,
  gatesOf,
  lineOf,
  lookAhead,
  type Maze,
  openMaze,
  push,
  reach,
  sameGate,
  standsAt,
  type Step,
  turnsOf,
  cellOf,
  walkTo,
} from './maze-board';
import type { FetchStage, MatchStage, Mind } from './maze-stages';

/** The mole always comes first, the hare second. */
export const [MOLE, HARE] = [0, 1] as const;

/** So many different books there are to look for. */
export const BOOKS = 14;

/** One book to fetch. */
export interface Task {
  /** The library as it was when the book was asked for. */
  readonly maze: Maze;
  /** The piece of floor the book lies on. */
  readonly book: number;
  /** Which book it is, from 1. */
  readonly kind: number;
  /** The fewest pushes it takes. */
  readonly best: number;
  /** So many pushes still count as thought through. */
  readonly goal: number;
}
/** With room for a try or two: nobody has to find the very shortest way. */
export const goalFor = (best: number): number => (best < 2 ? 2 : best * 2);

const farFrom = ({ size }: Maze, a: number, b: number): number =>
  Math.abs(Math.floor(a / size) - Math.floor(b / size)) + Math.abs((a % size) - (b % size));

/** Every single push that brings somebody to a book, wherever they stand before it. */
export function winners(
  maze: Maze,
  who: number,
  book: number,
  shut: Gate | null = null,
): readonly Step[] {
  const found: Step[] = [];
  const stands = reach(maze, standsAt(maze, who));
  for (const gate of gatesOf(maze)) {
    if (sameGate(gate, shut)) continue;
    for (let turn = 0; turn < (maze.spare ? turnsOf(maze.spare.open) : 1); turn++) {
      const after = push(maze, gate, turn);
      const goal = cellOf(after, book);
      if (goal < 0) continue;
      const near = reach(after, goal);
      const stand = stands.find((cell) => {
        const id = maze.tiles[cell]!.id;
        const there = after.spare?.id === id ? lineOf(maze, gate)[0]! : cellOf(after, id);
        return near.includes(there);
      });
      if (stand !== undefined) found.push({ stand, gate, turn });
    }
  }
  return found;
}
/** How many different pushes there are. */
const choices = (maze: Maze): number =>
  gatesOf(maze).length * (maze.spare ? turnsOf(maze.spare.open) : 1);

interface Wish {
  readonly best: number;
  readonly ride?: boolean;
  /** Not a book on this piece. */
  readonly taken?: number;
}
/** A piece of floor the book can lie on, so that it takes exactly so many pushes. */
export function placeBook(
  maze: Maze,
  who: number,
  { best, ride = false, taken = -1 }: Wish,
  random: Random,
): number | null {
  const from = standsAt(maze, who);
  const ahead = lookAhead(maze, who, { most: best });
  const still = ride ? lookAhead(maze, who, { most: best, stays: true }) : null;
  const far = maze.size > 3 ? 3 : 2;
  const fits = [...ahead].filter(([id, { pushes }]) => {
    const cell = cellOf(maze, id);
    return (
      pushes === best && id !== taken && cell >= 0 && farFrom(maze, from, cell) >= far &&
      !still?.has(id)
    ); // prettier-ignore
  });
  for (const [id] of shuffle(random, fits)) {
    // Where nearly every push would do, there is nothing to think about.
    if (best > 1 || winners(maze, who, id).length <= choices(maze) / 2) return id;
  }
  return null;
}

const TRIES = 400;
/** The book for the nth place of a round. On a tour the library stays as the child has left it. */
export function nextTask(
  stage: FetchStage,
  n: number,
  before: Maze | null,
  kind: number,
  random: Random = Math.random,
): Task {
  const best = stage.moves[n]!;
  const task = (maze: Maze, book: number, pushes: number): Task => ({ maze, book, kind, best: pushes, goal: goalFor(pushes) }); // prettier-ignore
  if (stage.tour && before) {
    for (const wish of [best, best === 1 ? 2 : 1]) {
      const book = placeBook(before, MOLE, { best: wish }, random);
      if (book !== null) return task(before, book, wish);
    }
  }
  for (let tries = 0; ; tries++) {
    const empty = openMaze(stage.plan, random);
    const maze = { ...empty, at: [empty.tiles[randomInt(random, 0, empty.tiles.length - 1)]!.id] };
    // A library like this one is always found long before; without the wish it surely is.
    const ride = stage.ride && tries < TRIES;
    const book = placeBook(maze, MOLE, { best, ride }, random);
    if (book !== null) return task(maze, book, best);
  }
}
/** Which books a round asks for: all different, the level's own one last. */
export const booksOf = (stage: number, count: number, random: Random): readonly number[] => {
  const others = Array.from({ length: BOOKS }, (_, n) => n + 1).filter((n) => n !== stage);
  return [...shuffle(random, others).slice(0, count - 1), stage];
};

// ---- Turn by turn with the hare ----------------------------------------------------------------------

export interface Want {
  readonly book: number;
  readonly kind: number;
}
export interface Match {
  readonly maze: Maze;
  readonly wants: readonly [Want, Want];
  readonly won: readonly [readonly number[], readonly number[]];
  readonly turn: 0 | 1;
  /** Nobody may push the last push back at once. */
  readonly shut: Gate | null;
}

/** The next book for one of them: a push away, not where the other one's is. */
function wish(
  maze: Maze,
  who: 0 | 1,
  taken: number,
  used: readonly number[],
  random: Random,
): Want | null {
  const book = placeBook(maze, who, { best: 1, taken }, random);
  if (book === null) return null;
  const free = Array.from({ length: BOOKS }, (_, n) => n + 1).filter((n) => !used.includes(n));
  return { book, kind: pick(random, free) };
}
export function openMatch(stage: MatchStage, random: Random = Math.random): Match {
  for (;;) {
    const empty = openMaze(stage.plan, random);
    const { size, tiles } = empty;
    const maze = { ...empty, at: [tiles[size * (size - 1)]!.id, tiles[size - 1]!.id] };
    const first = wish(maze, MOLE, -1, [], random);
    const second = first && wish(maze, HARE, first.book, [first.kind], random);
    if (first && second)
      return { maze, wants: [first, second], won: [[], []], turn: 0, shut: null };
  }
}
export function pushIn(match: Match, gate: Gate, turn: number): Match {
  return { ...match, maze: push(match.maze, gate, turn), shut: facing(gate) };
}
/** Whether somebody could walk to their book now. */
export const canFetch = ({ maze, wants }: Match, who: 0 | 1): boolean =>
  reach(maze, standsAt(maze, who)).includes(cellOf(maze, wants[who].book));

/** Somebody has walked to a cell. If their book lies there it is theirs, and they get a new wish. */
export function arrive(match: Match, who: 0 | 1, cell: number, random: Random = Math.random) {
  const maze = walkTo(match.maze, who, cell);
  const want = match.wants[who];
  if (maze.tiles[cell]!.id !== want.book) return { ...match, maze };
  const won = match.won.map((one, n) => (n === who ? [...one, want.kind] : one));
  const other = match.wants[who === MOLE ? HARE : MOLE];
  const used = [...won.flat(), other.kind];
  const next = wish(maze, who, other.book, used, random) ??
    // Nothing is a single push away: any piece but these.
    {
      book: pick(
        random,
        maze.tiles.filter(({ id }) => id !== other.book && !maze.at.includes(id)),
      ).id,
      kind: used.length < BOOKS ? pick(random, free(used)) : 1,
    };
  const wants = match.wants.map((one, n) => (n === who ? next : one));
  return { ...match, maze, won, wants } as unknown as Match;
}
const free = (used: readonly number[]) =>
  Array.from({ length: BOOKS }, (_, n) => n + 1).filter((n) => !used.includes(n));
export const otherTurn = (match: Match): Match => ({
  ...match,
  turn: match.turn === MOLE ? HARE : MOLE,
});

/** What the hare does: where it pushes, and where it walks to after that. */
export interface Thought {
  readonly step: Step;
  readonly to: number;
}
export function think(match: Match, mind: Mind, random: Random = Math.random): Thought {
  const { maze, wants, shut, turn } = match;
  const { book } = wants[turn];
  const gates = shuffle(
    random,
    gatesOf(maze).filter((gate) => !sameGate(gate, shut)),
  );
  /** Pushes here, and then goes as near to the book as it can get. */
  const tried = (gate: Gate, times: number): Thought & { readonly left: number } => {
    const after = push(maze, gate, times);
    const here = standsAt(after, turn);
    const goal = cellOf(after, book);
    const step = { stand: standsAt(maze, turn), gate, turn: times };
    if (goal < 0) return { step, to: here, left: Infinity };
    const cells = reach(after, here);
    const to = cells.reduce((a, b) => (farFrom(after, b, goal) < farFrom(after, a, goal) ? b : a));
    return { step, to, left: farFrom(after, to, goal) };
  };
  const all = gates.flatMap((gate) =>
    Array.from({ length: maze.spare ? turnsOf(maze.spare.open) : 1 }, (_, n) => tried(gate, n)),
  );
  const helps = all.filter(({ left }) => left === 0);
  if (helps.length === all.length || (helps.length && random() < mind.sees))
    return pick(random, helps);
  if (random() < mind.plans) {
    const misses = all.filter(({ left }) => left > 0);
    return misses.reduce((a, b) => (b.left < a.left ? b : a));
  }
  const some = tried(gates[0]!, randomInt(random, 0, 3));
  // Not looking where it pushes, it may still be lucky; but it does not walk on for nothing.
  return some.left ? { ...some, to: standsAt(push(maze, gates[0]!, some.step.turn), turn) } : some;
}

// ---- Help ---------------------------------------------------------------------------------------------

/** The first push of a shortest way: only its line is shown, not from which end. */
export function lineToPush(maze: Maze, book: number, most: number): Gate | null {
  return lookAhead(maze, MOLE, { most }).get(book)?.steps[0]?.gate ?? null;
}

// ---- Stars, points and time ----------------------------------------------------------------------

export const FETCH_POINTS = 30;
export const CLEAN_POINTS = 20;
/** Nobody can do it with fewer pushes. */
export const BEST_POINTS = 10;
export const CANDLE_POINTS = 15;
export const WIN_POINTS = 50;

/** Three stars for every book fetched within its goal; of four, one may go wrong. */
export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const good = clean.filter(Boolean).length;
  const missed = clean.length - good;
  if (missed === 0 || (missed === 1 && clean.length > 3)) return 3;
  return good * 2 >= clean.length ? 2 : 1;
}
/** Against the hare: three for winning, two when only a book was missing. */
export const matchStars = (mine: number, theirs: number): 1 | 2 | 3 =>
  mine > theirs ? 3 : theirs - mine === 1 ? 2 : 1;

export type MazePace = 'off' | 'relaxed' | 'normal' | 'fast';
/** Seconds the candle burns: something to look around, and so much for every push. */
export const MAZE_PACES = [
  { id: 'off', label: 'paceOff', look: 0, move: 0 },
  { id: 'relaxed', label: 'paceRelaxed', look: 25, move: 20 },
  { id: 'normal', label: 'paceNormal', look: 16, move: 14 },
  { id: 'fast', label: 'paceFast', look: 10, move: 9 },
] as const satisfies readonly { id: MazePace; label: string; look: number; move: number }[];
export const parseMazePace = (value: unknown): MazePace =>
  MAZE_PACES.find(({ id }) => id === value)?.id ?? 'off';
export function candleSeconds(pace: MazePace, best: number): number {
  const { look, move } = MAZE_PACES.find(({ id }) => id === pace)!;
  return look + move * best;
}
