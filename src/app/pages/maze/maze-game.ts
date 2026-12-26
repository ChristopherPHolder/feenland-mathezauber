import { pick, type Random, randomInt, shuffle } from '../../core/random';
import {
  apart,
  facing,
  freeGates,
  type Gate,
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
  wayTo,
} from './maze-board';
import type { FrameBook } from './maze-frame';
import type { FetchStage, MatchStage, Mind, Together } from './maze-stages';

/** The mole always comes first, the hare second. */
export const [MOLE, HARE] = [0, 1] as const;

/** So many different books there are to look for. */
export const BOOKS = 20;

/** What to fetch: one book, or a few at once. */
export interface Task {
  /** The library as it was when the books were asked for. */
  readonly maze: Maze;
  readonly books: readonly FrameBook[];
  /** The fewest pushes it takes. */
  readonly best: number;
  /** So many pushes still count as thought through. */
  readonly goal: number;
}
/** With room for a try or two: nobody has to find the very shortest way. */
export const goalFor = (best: number): number => (best < 2 ? 2 : best * 2);

const farFrom = ({ size }: Maze, a: number, b: number): number => apart(size, a, b);

/** Every single push that brings somebody to a book, wherever they stand before it. */
export function winners(
  maze: Maze,
  who: number,
  book: number,
  shut: Gate | null = null,
): readonly Step[] {
  const found: Step[] = [];
  const stands = reach(maze, standsAt(maze, who));
  for (const gate of freeGates(maze)) {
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
  freeGates(maze).length * (maze.spare ? turnsOf(maze.spare.open) : 1);

interface Wish {
  readonly best: number;
  readonly ride?: boolean;
  /** Not a book on this piece. */
  readonly taken?: number;
  /** The other one looks for it, too, and is not there already. */
  readonly rival?: number;
}
/** No book lies on a hatch, or where the cat sleeps. */
const isFree = ({ cat, doors }: Maze, id: number): boolean => id !== cat && !doors?.includes(id);
/**
 * Which books are worth looking for where there is something odd: one that cannot be reached so
 * quickly without the secret passage; one that would be quicker if the cat did not lie in the way.
 */
function plainer(maze: Maze, best: number): (id: number) => boolean {
  const { cat, doors, ...plain } = maze;
  if (doors) {
    const ahead = lookAhead(plain, MOLE, { most: best });
    return (id) => !ahead.has(id);
  }
  if (cat !== undefined && best > 1) {
    const ahead = lookAhead(plain, MOLE, { most: best - 1 });
    return (id) => ahead.has(id);
  }
  return () => true;
}

/** A piece of floor the book can lie on, so that it takes exactly so many pushes. */
export function placeBook(
  maze: Maze,
  who: number,
  { best, ride = false, taken = -1, rival }: Wish,
  random: Random,
): number | null {
  const from = standsAt(maze, who);
  const ahead = lookAhead(maze, who, { most: best });
  const still = ride ? lookAhead(maze, who, { most: best, stays: true }) : null;
  const far = maze.size > 3 ? 3 : 2;
  const odd = plainer(maze, best);
  const rivals = rival === undefined ? [] : reach(maze, standsAt(maze, rival));
  const fits = [...ahead].filter(([id, { pushes }]) => {
    const cell = cellOf(maze, id);
    return (
      pushes === best && id !== taken && cell >= 0 && farFrom(maze, from, cell) >= far &&
      !still?.has(id) && isFree(maze, id) && odd(id) && !rivals.includes(cell)
    ); // prettier-ignore
  });
  for (const [id] of shuffle(random, fits)) {
    // Where nearly every push would do, there is nothing to think about.
    if (best > 1 || winners(maze, who, id).length <= choices(maze) / 2) return id;
  }
  return null;
}

const TRIES = 400;
/** The books for the nth place of a round. On a tour the library stays as the child has left it. */
export function nextTask(
  stage: FetchStage,
  n: number,
  before: Maze | null,
  kinds: readonly number[],
  random: Random = Math.random,
): Task {
  const best = stage.moves[n]!;
  const task = (maze: Maze, tiles: readonly FrameBook[], pushes: number): Task => ({ maze, books: tiles, best: pushes, goal: goalFor(pushes) }); // prettier-ignore
  const one = (tile: number): readonly FrameBook[] => [{ tile, kind: kinds[0]!, who: MOLE }];
  const { together } = stage;
  if (stage.tour && before) {
    if (together) {
      for (let tries = 0; tries < 30; tries++) {
        const books = placeBooks(before, together, kinds, random);
        if (books) return task(before, books, best);
      }
    } else
      for (const wish of [best, best === 1 ? 2 : 1]) {
        const book = placeBook(before, MOLE, { best: wish }, random);
        if (book !== null) return task(before, one(book), wish);
      }
  }
  for (let tries = 0; ; tries++) {
    const empty = openMaze(stage.plan, random);
    const free = empty.tiles.filter(({ id }) => isFree(empty, id));
    const at = [free[randomInt(random, 0, free.length - 1)]!.id];
    if (together === 'both') at.push(pick(random, free.filter(({ id }) => id !== at[0])).id); // prettier-ignore
    const maze = { ...empty, at };
    if (together) {
      const books = placeBooks(maze, together, kinds, random);
      if (books) return task(maze, books, best);
      continue;
    }
    // A library like this one is always found long before; without the wish it surely is.
    const ride = stage.ride && tries < TRIES;
    const book = placeBook(maze, MOLE, { best, ride }, random);
    if (book !== null) return task(maze, one(book), best);
  }
}

// ---- Several books at once ------------------------------------------------------------------------------

/** A book somebody can walk to now, the nearest one first, and where it lies. */
export function nearest(
  maze: Maze,
  books: readonly FrameBook[],
): { readonly book: FrameBook; readonly cell: number } | null {
  const found = books.flatMap((book) => {
    const cell = cellOf(maze, book.tile);
    const way = cell < 0 ? null : wayTo(maze, standsAt(maze, book.who), cell);
    return way ? [{ book, cell, long: way.length }] : [];
  });
  return found.sort((a, b) => a.long - b.long)[0] ?? null;
}
/** Everybody fetches what they can get to, and stays where the last book was. */
function fetchAll(maze: Maze, books: readonly FrameBook[]) {
  let now = maze;
  let left = books;
  for (let one = nearest(now, left); one; one = nearest(now, left)) {
    const { book, cell } = one;
    now = walkTo(now, book.who, cell);
    left = left.filter((other) => other !== book);
  }
  return { maze: now, left };
}
const turnsNow = ({ spare }: Maze): readonly number[] =>
  Array.from({ length: spare ? turnsOf(spare.open) : 1 }, (_, turn) => turn);

function within(maze: Maze, books: readonly FrameBook[], most: number): readonly Step[] | null {
  const stands = reach(maze, standsAt(maze, MOLE));
  for (const gate of freeGates(maze)) {
    for (const turn of turnsNow(maze)) {
      const seen = new Set<number>();
      for (const stand of stands) {
        const pushed = push(walkTo(maze, MOLE, stand), gate, turn);
        const here = standsAt(pushed, MOLE);
        if (seen.has(here)) continue;
        for (const cell of reach(pushed, here)) seen.add(cell);
        const after = fetchAll(pushed, books);
        const step = { stand, gate, turn };
        if (!after.left.length) return [step];
        const more = most > 1 ? within(after.maze, after.left, most - 1) : null;
        if (more) return [step, ...more];
      }
    }
  }
  return null;
}
/** The fewest pushes that bring all these books in; null when it takes more than `most`. */
export function solveBooks(
  maze: Maze,
  books: readonly FrameBook[],
  most: number,
): readonly Step[] | null {
  for (let n = 1; n <= most; n++) {
    const steps = within(maze, books, n);
    if (steps) return steps;
  }
  return null;
}

/** Every push from where they stand, and what the library looks like after it. */
const pushes = (maze: Maze): readonly Maze[] =>
  freeGates(maze).flatMap((gate) => turnsNow(maze).map((turn) => push(maze, gate, turn)));

/** Books for a task of several, or null when this library has no good place for them. */
export function placeBooks(
  maze: Maze,
  together: Together,
  kinds: readonly number[],
  random: Random,
): readonly FrameBook[] | null {
  /** The pieces somebody gets to only by this push, not too close to them or to those taken. */
  const fresh = (after: Maze, who: 0 | 1, taken: readonly number[]) => {
    // Nor where the other one could walk already: that would look like a way.
    const now = maze.at.flatMap((_, n) => reach(maze, standsAt(maze, n))).map((cell) => maze.tiles[cell]!.id); // prettier-ignore
    return reach(after, standsAt(after, who)).map((cell) => after.tiles[cell]!.id).filter((id) => {
      const cell = cellOf(maze, id);
      return cell >= 0 && !now.includes(id) && !maze.at.includes(id) && farFrom(maze, cell, standsAt(maze, who)) > 1 &&
        taken.every((other) => other !== id && farFrom(maze, cell, cellOf(maze, other)) > 1);
    }); // prettier-ignore
  };
  const all = pushes(maze);
  const lay = (tiles: readonly number[]): readonly FrameBook[] =>
    tiles.map((tile, n) => ({
      tile,
      kind: kinds[n]!,
      who: together === 'both' && n ? HARE : MOLE,
    }));
  for (const after of shuffle(random, all).slice(0, 12)) {
    const first = fresh(after, MOLE, []);
    if (!first.length) continue;
    const one = pick(random, first);
    if (together === 'three') {
      const there = walkTo(after, MOLE, cellOf(after, one));
      for (const next of shuffle(random, pushes(there)).slice(0, 8)) {
        const two = fresh(next, MOLE, [one]);
        if (!two.length) continue;
        const second = pick(random, two);
        const three = fresh(next, MOLE, [one, second]);
        if (!three.length) continue;
        const books = lay(shuffle(random, [one, second, pick(random, three)]));
        // One push is never enough for all three of them.
        if (!within(maze, books, 1)) return books;
      }
      continue;
    }
    const second = fresh(after, together === 'both' ? HARE : MOLE, [one]);
    if (!second.length) continue;
    const books = lay([one, pick(random, second)]);
    const left = all.map((push) => fetchAll(push, books).left.length);
    // Few pushes open both ways, and there is one that opens only one of them.
    if (left.filter((n) => !n).length <= Math.ceil(all.length / 5) && left.includes(1))
      return books;
  }
  return null;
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
  /** There is only one book at a time, and both of them want it. */
  readonly same?: boolean;
}

/** One book for both of them: a push away for whoever is next, and nobody can walk there yet. */
function sharedWish(maze: Maze, next: 0 | 1, used: readonly number[], random: Random): Want | null {
  const rival = next === MOLE ? HARE : MOLE;
  const book = placeBook(maze, next, { best: 1, rival }, random);
  return book === null ? null : { book, kind: pick(random, free(used)) };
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
  return { book, kind: pick(random, free(used)) };
}
export function openMatch(stage: MatchStage, random: Random = Math.random): Match {
  for (;;) {
    const empty = openMaze(stage.plan, random);
    const { size, tiles } = empty;
    const maze = { ...empty, at: [tiles[size * (size - 1)]!.id, tiles[size - 1]!.id] };
    if (stage.same) {
      const one = sharedWish(maze, MOLE, [], random);
      if (!one || !winners(maze, HARE, one.book).length) continue;
      return { maze, wants: [one, one], won: [[], []], turn: 0, shut: null, same: true };
    }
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
  if (match.same) {
    const used = won.flat();
    let one = sharedWish(maze, who === MOLE ? HARE : MOLE, used, random);
    if (!one) {
      // Nothing is a single push away: any piece that nobody can walk to yet.
      const near = maze.at.flatMap((_, n) => reach(maze, standsAt(maze, n)));
      const rest = maze.tiles.filter((_, cell) => !near.includes(cell));
      const others = maze.tiles.filter(({ id }) => id !== want.book && !maze.at.includes(id));
      one = { book: pick(random, rest.length ? rest : others).id, kind: pick(random, free(used)) };
    }
    return { ...match, maze, won, wants: [one, one] } as unknown as Match;
  }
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
    freeGates(maze).filter((gate) => !sameGate(gate, shut)),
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
export function lineToPush(maze: Maze, books: readonly FrameBook[], most: number): Gate | null {
  const steps = books.length > 1 ? solveBooks(maze, books, Math.min(2, most)) : null;
  if (steps) return steps[0]!.gate;
  // All of them at once is too far off: then one after the other.
  for (const { tile, who } of books) {
    const ahead = lookAhead(maze, who, { most: most + 1 }).get(tile);
    if (ahead?.steps.length) return ahead.steps[0]!.gate;
  }
  return null;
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
