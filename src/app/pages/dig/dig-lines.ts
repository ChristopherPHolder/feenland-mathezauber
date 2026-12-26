import type { Glaze } from './dig-pictures';

/**
 * The logic of the wall: numbers beside every row and above every column say how many stones lie
 * side by side. Nothing here knows about pictures, stages or the screen.
 */

/**
 * What is known about a square: nothing yet, a stone lies there, or nothing does. On a wall in two
 * colours a stone may be known to have the first or the second one.
 */
export type Known = 'sand' | 'stone' | 'first' | 'second' | 'none';
/** The numbers of a line, from the left or from the top; null when the wind has worn them away. */
export type Clue = readonly number[] | null;
/** The first or the second colour of a wall. */
export type Tone = 1 | 2;
/** What lies on a square: nothing, or a stone. */
export type Lies = 0 | Tone;
/** How the numbers of a line are meant, when they are no common ones. */
export interface Reading {
  /** One number for all the stones of the line, wherever they lie. */
  readonly round?: boolean;
  /** The colour of every number: stones of two colours need no gap between them. */
  readonly tones?: readonly Tone[];
  /** The right end of the line is the same as the left one. */
  readonly mirror?: boolean;
}

export function clueOf(line: readonly boolean[]): readonly number[] {
  const runs: number[] = [];
  line.forEach((stone, n) => {
    if (!stone) return;
    if (line[n - 1]) runs[runs.length - 1]!++;
    else runs.push(1);
  });
  return runs.length ? runs : [0];
}

/** The same on a wall in two colours: a new colour is a new number. */
export function toneClueOf(line: readonly Lies[]): { clue: readonly number[]; tones: Tone[] } {
  const clue: number[] = [];
  const tones: Tone[] = [];
  line.forEach((lies, n) => {
    if (!lies) return;
    if (line[n - 1] === lies) return void clue[clue.length - 1]!++;
    clue.push(1);
    tones.push(lies);
  });
  return { clue: clue.length ? clue : [0], tones };
}

const mayBe = (known: Known, lies: Lies): boolean => {
  if (known === 'sand') return true;
  if (known === 'none') return !lies;
  return known === 'stone' ? !!lies : lies === (known === 'first' ? 1 : 2);
};
/** Every way the stones of a line can lie, given what is known about it. */
export function waysOf(
  clue: Clue,
  known: readonly Known[],
  { round, tones, mirror }: Reading = {},
): readonly (readonly Lies[])[] {
  if (!clue) return [];
  const ways: (readonly Lies[])[] = [];
  const { length } = known;
  if (round) {
    const lay = (left: number, line: readonly Lies[]) => {
      if (left > length - line.length) return;
      if (line.length === length) return void ways.push(line);
      if (left && mayBe(known[line.length]!, 1)) lay(left - 1, [...line, 1]);
      if (mayBe(known[line.length]!, 0)) lay(left, [...line, 0]);
    };
    lay(clue[0]!, []);
  } else {
    const runs = clue.filter((run) => run > 0);
    const place = (run: number, line: readonly Lies[]) => {
      const from = line.length;
      if (run === runs.length) {
        const rest = known.slice(from);
        if (rest.every((one) => mayBe(one, 0))) ways.push([...line, ...rest.map(() => 0 as const)]);
        return;
      }
      const tone = tones?.[run] ?? 1;
      const gap = run + 1 < runs.length && (!tones || tones[run + 1] === tone);
      for (let start = from; start + runs[run]! <= length; start++) {
        // Whatever is skipped must not be a stone.
        if (start > from && !mayBe(known[start - 1]!, 0)) break;
        const end = start + runs[run]!;
        if (!known.slice(start, end).every((one) => mayBe(one, tone))) continue;
        if (gap && (end === length || !mayBe(known[end]!, 0))) continue;
        place(run + 1, [
          ...line,
          ...known.slice(from, start).map(() => 0 as const),
          ...known.slice(start, end).map(() => tone),
          ...(gap ? [0 as const] : []),
        ]);
      }
    };
    place(0, []);
  }
  return mirror ? ways.filter((way) => way.every((one, n) => one === way.at(-1 - n))) : ways;
}

/** The squares of a line that can be named for certain now, and could not before. */
export function certainIn(
  clue: Clue,
  known: readonly Known[],
  reading?: Reading,
): readonly {
  readonly at: number;
  readonly is: 'stone' | 'none';
  /** Its colour, where that is certain as well. */
  readonly tone: Tone | null;
}[] {
  const ways = waysOf(clue, known, reading);
  if (!ways.length) return [];
  return known.flatMap((square, at) => {
    if (square !== 'sand') return [];
    const stones = ways.filter((way) => way[at]).length;
    if (stones && stones < ways.length) return [];
    const [first] = ways;
    const tone = ways.every((way) => way[at] === first![at]) ? first![at]! || null : null;
    return [{ at, is: stones ? ('stone' as const) : ('none' as const), tone }];
  });
}

/** Something for every row and every column. */
export interface Sides<T> {
  readonly rows: readonly T[];
  readonly columns: readonly T[];
}
export interface Clues {
  readonly rows: readonly Clue[];
  readonly columns: readonly Clue[];
  /** Whose number is a round one: all the stones of the line, wherever they lie. */
  readonly round?: Sides<boolean>;
  /** The colours of all the numbers, on a wall in two colours. */
  readonly tones?: Sides<readonly Tone[]> & { readonly glazes: readonly [Glaze, Glaze] };
  /** The left and the right half of the wall are the same. */
  readonly mirror?: boolean;
}
/** A row or a column of the wall. */
export interface Line {
  readonly way: 'row' | 'column';
  readonly n: number;
}
export const linesOf = ({ rows, columns }: Clues): readonly Line[] => [
  ...rows.map((_, n) => ({ way: 'row', n }) as const),
  ...columns.map((_, n) => ({ way: 'column', n }) as const),
];
/** The squares of a line, as numbers into the wall read row by row. */
export const squaresOf = ({ rows, columns }: Clues, { way, n }: Line): readonly number[] =>
  way === 'row'
    ? columns.map((_, x) => n * columns.length + x)
    : rows.map((_, y) => y * columns.length + n);
export const clueAt = (clues: Clues, { way, n }: Line): Clue =>
  (way === 'row' ? clues.rows : clues.columns)[n]!;

const sideOf = <T>(sides: Sides<T> | undefined, { way, n }: Line): T | undefined =>
  (way === 'row' ? sides?.rows : sides?.columns)?.[n];
export const readingOf = (clues: Clues, line: Line): Reading => ({
  round: sideOf(clues.round, line),
  tones: sideOf(clues.tones, line),
  mirror: clues.mirror && line.way === 'row',
});
/** The square on the other half of a wall whose halves are the same; elsewhere the square itself. */
export function twinOf({ columns: { length }, mirror }: Clues, n: number): number {
  return mirror ? n - (n % length) + length - 1 - (n % length) : n;
}

/** What a line says for certain, as squares of the wall. */
export function readLine(clues: Clues, known: readonly Known[], line: Line) {
  const squares = squaresOf(clues, line);
  return certainIn(
    clueAt(clues, line),
    squares.map((square) => known[square]!),
    readingOf(clues, line),
  ).map(({ at, is, tone }) => ({ square: squares[at]!, is, tone }));
}
/** In how many ways a line can still lie. */
export const countWays = (clues: Clues, known: readonly Known[], line: Line): number =>
  waysOf(
    clueAt(clues, line),
    squaresOf(clues, line).map((square) => known[square]!),
    readingOf(clues, line),
  ).length;

export interface Solution {
  readonly known: readonly Known[];
  readonly solved: boolean;
  /** How many lines had to be read before all was clear. */
  readonly reads: number;
  /** How often one has to go round the whole wall. */
  readonly rounds: number;
}
/**
 * Solves a wall the way a child does it: one line at a time, and never by trying out. `found` are
 * squares whose stone lies free from the start.
 */
export function solveByLines(clues: Clues, found: readonly number[] = []): Solution {
  const lines = linesOf(clues);
  let known: readonly Known[] = Array.from(
    { length: clues.rows.length * clues.columns.length },
    (_, n) => (found.includes(n) ? 'stone' : 'sand'),
  );
  let reads = 0;
  let rounds = 0;
  for (let more = true; more && known.includes('sand');) {
    more = false;
    rounds++;
    for (const line of lines) {
      const news = readLine(clues, known, line);
      if (!news.length) continue;
      more = true;
      reads++;
      const next = [...known];
      for (const { square, is, tone } of news)
        next[square] = next[twinOf(clues, square)] =
          clues.tones && tone ? (tone === 1 ? 'first' : 'second') : is;
      known = next;
    }
  }
  return { known, solved: !known.includes('sand'), reads, rounds };
}
