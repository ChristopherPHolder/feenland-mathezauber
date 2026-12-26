/**
 * How cogs turn each other. Everything lies on a table and is seen from above; `y` goes down, and
 * 1 is clockwise. A cog's size is its radius, and it has eight teeth for every step of size, so
 * whatever touches goes past at the same speed: how fast a cog turns depends on its own size and
 * that of the first one, never on what is between them.
 */
export type Size = 1 | 2 | 3;
export type Way = 1 | -1;
export const SIZES: readonly Size[] = [1, 2, 3];
export const teethOf = (size: Size): number => size * 8;

export interface Peg {
  readonly x: number;
  readonly y: number;
}
export interface Cog extends Peg {
  readonly size: Size;
}
/** Two cogs far apart turn together. With a crossed belt the second one goes the other way. */
export interface Belt {
  readonly a: number;
  readonly b: number;
  readonly crossed: boolean;
}
/** A cog, or an empty peg. */
export type Spot = Cog | null;

export const distance = (a: Peg, b: Peg): number => Math.hypot(a.x - b.x, a.y - b.y);
const NEAR = 0.03;
export const touches = (a: Cog, b: Cog): boolean =>
  Math.abs(distance(a, b) - a.size - b.size) < NEAR;
export const overlaps = (a: Cog, b: Cog): boolean => distance(a, b) < a.size + b.size - NEAR;

export interface Run {
  /** Turns of every cog for one turn of the first: 1 is clockwise at its speed. Null: it stands still. */
  readonly turns: readonly (number | null)[];
  /** How many cogs are before it, from the first one. */
  readonly steps: readonly (number | null)[];
  /** Two cogs that want to turn against each other: nothing moves at all. */
  readonly stuck: readonly [number, number] | null;
}

/** What turns when the first cog does. */
export function run(spots: readonly Spot[], belts: readonly Belt[] = []): Run {
  const turns: (number | null)[] = spots.map(() => null);
  const steps: (number | null)[] = spots.map(() => null);
  let stuck: readonly [number, number] | null = null;
  const first = spots[0];
  if (!first) return { turns, steps, stuck };
  turns[0] = 1;
  steps[0] = 0;
  const queue = [0];
  for (let n = queue.shift(); n !== undefined; n = queue.shift()) {
    const cog = spots[n]!;
    const pass = (to: number, way: Way) => {
      const next = spots[to];
      if (!next || to === n) return;
      const turn = (way * turns[n]! * cog.size) / next.size;
      const before = turns[to];
      if (before === null || before === undefined) {
        turns[to] = turn;
        steps[to] = steps[n]! + 1;
        queue.push(to);
      } else if (Math.sign(before) !== Math.sign(turn)) stuck ??= [n!, to];
    };
    spots.forEach((next, to) => next && to !== n && touches(cog, next) && pass(to, -1));
    for (const { a, b, crossed } of belts) {
      const way = crossed ? -1 : 1;
      if (a === n) pass(b, way);
      if (b === n) pass(a, way);
    }
  }
  return { turns, steps, stuck };
}

// ---- A machine that is not finished yet --------------------------------------------------------------

/** Faster or slower than the hamster's own cog. */
export type Pace = 'hare' | 'snail';
/** Somebody who stands on a cog and wants to dance. */
export interface Dancer {
  /** The number of its cog, or of its peg: those are counted on after the cogs. */
  readonly at: number;
  readonly who: number;
  /** The way round it wants to turn. Null: any will do. */
  readonly way: Way | null;
  readonly pace: Pace | null;
}
export type Kind =
  /** Put cogs on the pegs. */
  | 'set'
  /** Say who it will be, before it runs. */
  | 'pick'
  /** Take one cog out, so that it runs. */
  | 'take'
  /** Say how often somebody goes round. */
  | 'count';
/** What is asked about the dancers when picking one. */
export type Ask = 'way' | 'fast' | 'slow' | 'same';

export interface Board {
  readonly kind: Kind;
  readonly ask: Ask | null;
  readonly width: number;
  readonly height: number;
  /** The hamster turns the first one. */
  readonly cogs: readonly Cog[];
  readonly pegs: readonly Peg[];
  /** What lies ready for the pegs. */
  readonly tray: readonly Size[];
  readonly belts: readonly Belt[];
  readonly dancers: readonly Dancer[];
  /** The hamster's cog goes round so often; the choices for how often the dancer does. */
  readonly rounds: number;
  readonly choices: readonly number[];
  /** The hamster runs from the start: whatever is put up turns at once. */
  readonly live: boolean;
}
export type Put = readonly (Size | null)[];

/** Everything on the table: the cogs, and what has been put on the pegs. */
export const spotsOf = ({ cogs, pegs }: Board, put: Put, out: number | null = null): readonly Spot[] => [
  ...cogs.map((cog, n) => (n === out ? null : cog)),
  ...pegs.map(({ x, y }, n) => (put[n] ? { x, y, size: put[n] } : null)),
]; // prettier-ignore
/** A cog of this size finds room on this peg. */
export function fits(board: Board, put: Put, peg: number, size: Size): boolean {
  const at = board.pegs[peg];
  if (!at) return false;
  const cog = { ...at, size };
  return spotsOf(board, put).every((other, n) => !other || n === board.cogs.length + peg || !overlaps(cog, other)); // prettier-ignore
}
export const usedOf = (put: Put, size: Size): number => put.filter((one) => one === size).length;
export const leftOf = ({ tray }: Board, put: Put, size: Size): number =>
  tray.filter((one) => one === size).length - usedOf(put, size);

export type Trouble = 'stuck' | 'still' | 'way' | 'pace';
/** What keeps this dancer from dancing. */
export function troubleOf({ at, way, pace }: Dancer, { turns, stuck }: Run): Trouble | null {
  if (stuck) return 'stuck';
  const turn = turns[at];
  if (!turn) return 'still';
  if (way && Math.sign(turn) !== way) return 'way';
  const speed = Math.abs(turn);
  return (pace === 'hare' && speed < 1.01) || (pace === 'snail' && speed > 0.99) ? 'pace' : null;
}
export const dances = (board: Board, now: Run): boolean =>
  board.dancers.every((dancer) => !troubleOf(dancer, now));

/** The dancer that is asked for. */
export function answerOf({ cogs, belts, dancers, ask }: Board): number {
  const { turns } = run(cogs, belts);
  const speed = dancers.map(({ at }) => Math.abs(turns[at] ?? 0));
  if (ask === 'fast') return speed.indexOf(Math.max(...speed));
  if (ask === 'slow') return speed.indexOf(Math.min(...speed));
  if (ask === 'same') return speed.findIndex((one) => Math.abs(one - 1) < 0.01);
  return dancers.findIndex(({ at, way }) => Math.sign(turns[at] ?? 0) === way);
}
/** How often the dancer goes round. */
export const roundsOf = ({ cogs, dancers, rounds }: Board): number =>
  Math.round((rounds * cogs[0]!.size) / cogs[dancers[0]!.at]!.size);
