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
  /** It lies upstairs, over the others. Two cogs over each other sit on one axle. */
  readonly floor?: 1;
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
export const level = (a: Cog, b: Cog): boolean => a.floor === b.floor;
export const touches = (a: Cog, b: Cog): boolean =>
  level(a, b) && Math.abs(distance(a, b) - a.size - b.size) < NEAR;
export const overlaps = (a: Cog, b: Cog): boolean =>
  level(a, b) && distance(a, b) < a.size + b.size - NEAR;
/** One over the other on the same axle: they go round together. */
export const oneAxle = (a: Cog, b: Cog): boolean => !level(a, b) && distance(a, b) < NEAR;

export interface Run {
  /** Turns of every cog for one turn of the hamster's: 1 is clockwise at its speed. Null: it stands still. */
  readonly turns: readonly (number | null)[];
  /** How many cogs are before it, from the hamster's on. */
  readonly steps: readonly (number | null)[];
  /** Two cogs that want to turn against each other: nothing moves at all. */
  readonly stuck: readonly [number, number] | null;
}

/** What turns when the hamster runs on a cog, the first one if nothing else is said. */
export function run(spots: readonly Spot[], belts: readonly Belt[] = [], from = 0): Run {
  const turns: (number | null)[] = spots.map(() => null);
  const steps: (number | null)[] = spots.map(() => null);
  let stuck: readonly [number, number] | null = null;
  if (!spots[from]) return { turns, steps, stuck };
  turns[from] = 1;
  steps[from] = 0;
  const queue = [from];
  for (let n = queue.shift(); n !== undefined; n = queue.shift()) {
    const cog = spots[n]!;
    const pass = (to: number, way: Way, axle = false) => {
      const next = spots[to];
      if (!next || to === n) return;
      const turn = axle ? turns[n]! : (way * turns[n]! * cog.size) / next.size;
      const before = turns[to];
      if (before === null || before === undefined) {
        turns[to] = turn;
        steps[to] = steps[n]! + 1;
        queue.push(to);
      } else if (Math.sign(before) !== Math.sign(turn)) stuck ??= [n!, to];
    };
    spots.forEach((next, to) => {
      if (!next || to === n) return;
      if (touches(cog, next)) pass(to, -1);
      else if (oneAxle(cog, next)) pass(to, 1, true);
    });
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
  /** It wants to go round exactly so often while the hamster does its rounds. */
  readonly times?: number;
}
export type Kind =
  /** Put cogs on the pegs. */
  | 'set'
  /** Say who it will be, before it runs. */
  | 'pick'
  /** Take one cog out, so that it runs. */
  | 'take'
  /** Say how often somebody goes round. */
  | 'count'
  /** Find the cog the hamster has to run on. */
  | 'seat'
  /** Cross belts, or uncross them. */
  | 'twist';
/** What is asked about the dancers when picking one. */
export type Ask = 'way' | 'fast' | 'slow' | 'same' | 'still' | 'moves';

export interface Board {
  readonly kind: Kind;
  readonly ask: Ask | null;
  readonly width: number;
  readonly height: number;
  /** The hamster turns the first one, or starts there when it may move. */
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

/** `more`, `less`: round too often, or not often enough. */
export type Trouble = 'stuck' | 'still' | 'way' | 'pace' | 'more' | 'less';
/** What keeps this dancer from dancing. */
export function troubleOf(
  { at, way, pace, times }: Dancer,
  { turns, stuck }: Run,
  rounds = 0,
): Trouble | null {
  if (stuck) return 'stuck';
  const turn = turns[at];
  if (!turn) return 'still';
  if (way && Math.sign(turn) !== way) return 'way';
  const speed = Math.abs(turn);
  if (times) {
    const off = speed * rounds - times;
    return Math.abs(off) < 0.01 ? null : off > 0 ? 'more' : 'less';
  }
  return (pace === 'hare' && speed < 1.01) || (pace === 'snail' && speed > 0.99) ? 'pace' : null;
}
export const dances = (board: Board, now: Run): boolean =>
  board.dancers.every((dancer) => !troubleOf(dancer, now, board.rounds));

/** The dancer that is asked for. */
export function answerOf({ cogs, belts, dancers, ask }: Board): number {
  const { turns } = run(cogs, belts);
  const speed = dancers.map(({ at }) => Math.abs(turns[at] ?? 0));
  if (ask === 'fast') return speed.indexOf(Math.max(...speed));
  if (ask === 'slow') return speed.indexOf(Math.min(...speed));
  if (ask === 'still') return speed.indexOf(0);
  if (ask === 'moves') return speed.findIndex((one) => one > 0);
  if (ask === 'same') return speed.findIndex((one) => Math.abs(one - 1) < 0.01);
  return dancers.findIndex(({ at, way }) => Math.sign(turns[at] ?? 0) === way);
}
/** How often the dancer goes round. */
export const roundsOf = ({ cogs, belts, dancers, rounds }: Board): number =>
  Math.round(rounds * Math.abs(run(cogs, belts).turns[dancers[0]!.at] ?? 0));
