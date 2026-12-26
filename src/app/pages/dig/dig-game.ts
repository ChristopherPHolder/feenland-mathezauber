import {
  countWays,
  type Known,
  type Line,
  linesOf,
  readLine,
  squaresOf,
  twinOf,
} from './dig-lines';
import type { DigTask } from './dig-stages';

/**
 * A square of the wall: under its sand still, with a flag ("nothing here"), a stone that was found,
 * or the bare wall.
 */
export type Square = 'sand' | 'flag' | 'stone' | 'bare';
export interface DigPlay {
  readonly task: DigTask;
  readonly squares: readonly Square[];
  /** The stones in the order the child found them: a storm covers the last ones again. */
  readonly order: readonly number[];
  /** How often the brush found nothing. */
  readonly slips: number;
}
export const startPlay = (task: DigTask): DigPlay =>
  sweep({
    task,
    // Some stones may lie free already: the wind was here before.
    squares: task.picture.squares.map((_, n) => (task.found.includes(n) ? 'stone' : 'sand')),
    order: [],
    slips: 0,
  });

const isStone = ({ task }: DigPlay, n: number): boolean => task.picture.squares[n] !== null;
/** All the stones of a line are found: its number is done. */
export const isRead = (play: DigPlay, line: Line): boolean =>
  squaresOf(play.task.clues, line).every((n) => !isStone(play, n) || play.squares[n] === 'stone');
export const isDone = (play: DigPlay): boolean =>
  play.squares.every((square, n) => !isStone(play, n) || square === 'stone');

/** Where a line is done nothing else can lie: the rest of its sand trickles down by itself. */
function sweep(play: DigPlay): DigPlay {
  const bare = new Set(
    linesOf(play.task.clues)
      .filter((line) => isRead(play, line))
      .flatMap((line) => squaresOf(play.task.clues, line))
      .filter((n) => play.squares[n] === 'sand' || play.squares[n] === 'flag'),
  );
  if (!bare.size) return play;
  return { ...play, squares: play.squares.map((square, n) => (bare.has(n) ? 'bare' : square)) };
}
/** Where the two halves of a wall are the same, what happens on one happens on the other. */
const twins = ({ task }: DigPlay, n: number): readonly number[] => [
  ...new Set([n, twinOf(task.clues, n)]),
];
const change = (play: DigPlay, n: number, to: Square): DigPlay => {
  const both = twins(play, n);
  return { ...play, squares: play.squares.map((square, k) => (both.includes(k) ? to : square)) };
};

/** Brushes the sand off a square. A flag on it is taken away first. */
export function dig(play: DigPlay, n: number): DigPlay {
  if (play.squares[n] === 'flag') return change(play, n, 'sand');
  if (play.squares[n] !== 'sand') return play;
  if (!isStone(play, n)) return { ...change(play, n, 'bare'), slips: play.slips + 1 };
  return sweep({ ...change(play, n, 'stone'), order: [...play.order, ...twins(play, n)] });
}
/** Puts up a flag, or takes it down. */
export function flag(play: DigPlay, n: number): DigPlay {
  const square = play.squares[n];
  if (square === 'sand') return change(play, n, 'flag');
  return square === 'flag' ? change(play, n, 'sand') : play;
}

/** So many stones a storm covers again. */
const STORM = 3;
export function storm(play: DigPlay): DigPlay {
  if (isDone(play)) return play;
  const covered = new Set(play.order.slice(-STORM).flatMap((n) => twins(play, n)));
  if (!covered.size) return play;
  return {
    ...play,
    squares: play.squares.map((square, n) => (covered.has(n) ? 'sand' : square)),
    order: play.order.filter((n) => !covered.has(n)),
  };
}

// ---- The help --------------------------------------------------------------------------------------

/** A stone that lies free shows its colour as well. */
const stoneAt = ({ task }: DigPlay, n: number): Known => {
  const glazes = task.clues.tones?.glazes;
  if (!glazes) return 'stone';
  return task.picture.squares[n] === glazes[0] ? 'first' : 'second';
};
const knownOf = (play: DigPlay): readonly Known[] =>
  play.squares.map((square, n) =>
    square === 'stone'
      ? stoneAt(play, n)
      : square === 'bare' || (square === 'flag' && !isStone(play, n))
        ? 'none'
        : 'sand',
  );
export type Advice =
  /** This flag stands on a stone. */
  | { readonly kind: 'wrong'; readonly square: number }
  /** In this line something is certain. */
  | { readonly kind: 'line'; readonly line: Line }
  /** And here is what. */
  | {
      readonly kind: 'square';
      readonly line: Line;
      readonly square: number;
      readonly is: 'stone' | 'none';
    };
/** What the old map shows: first the line to look at, and asked again a square of it. */
export function adviceFor(play: DigPlay, again: boolean): Advice | null {
  const wrong = play.squares.findIndex((square, n) => square === 'flag' && isStone(play, n));
  if (wrong >= 0) return { kind: 'wrong', square: wrong };
  const { clues } = play.task;
  const known = knownOf(play);
  const best = linesOf(clues)
    .flatMap((line) => {
      const news = readLine(clues, known, line);
      if (!news.length) return [];
      const ways = countWays(clues, known, line);
      // The easiest line first, and rather one with a stone in it.
      return [{ line, news, hard: ways + (news.some(({ is }) => is === 'stone') ? 0 : 50) }];
    })
    .sort((a, b) => a.hard - b.hard)[0];
  if (!best) return null;
  const { line, news } = best;
  if (!again) return { kind: 'line', line };
  const { square, is } = news.find((one) => one.is === 'stone') ?? news[0]!;
  return { kind: 'square', line, square, is };
}

// ---- Stars, points and time ----------------------------------------------------------------------

export const DONE_POINTS = 20;
/** The child read the wall itself. */
export const CLEAN_POINTS = 20;
/** Not one square for nothing, and no help. */
export const NEAT_POINTS = 10;
export const CLOCK_POINTS = 15;
/** One slip of the finger is forgiven. */
export const FREE_SLIPS = 1;

/** Three stars when every wall was read alone, two when at least half of them were. */
export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const good = clean.filter(Boolean).length;
  if (good === clean.length) return 3;
  return good * 2 >= clean.length ? 2 : 1;
}

export type DigPace = 'off' | 'relaxed' | 'normal' | 'fast';
/** Seconds until the sandstorm: to look, and for every square of the wall. */
export const DIG_PACES = [
  { id: 'off', label: 'paceOff', look: 0, square: 0 },
  { id: 'relaxed', label: 'paceRelaxed', look: 18, square: 2.4 },
  { id: 'normal', label: 'paceNormal', look: 12, square: 1.6 },
  { id: 'fast', label: 'paceFast', look: 8, square: 1 },
] as const satisfies readonly { id: DigPace; label: string; look: number; square: number }[];
export const parseDigPace = (value: unknown): DigPace =>
  DIG_PACES.find(({ id }) => id === value)?.id ?? 'off';
export function clockSeconds(pace: DigPace, { picture }: DigTask): number {
  const { look, square } = DIG_PACES.find(({ id }) => id === pace)!;
  return Math.round(look + square * picture.squares.length);
}
