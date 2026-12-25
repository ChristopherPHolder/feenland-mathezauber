/**
 * The logic of the wall: numbers beside every row and above every column say how many stones lie
 * side by side. Nothing here knows about pictures, stages or the screen.
 */

/** What is known about a square: nothing yet, a stone lies there, or nothing does. */
export type Known = 'sand' | 'stone' | 'none';
/** The numbers of a line, from the left or from the top; null when the wind has worn them away. */
export type Clue = readonly number[] | null;

export function clueOf(line: readonly boolean[]): readonly number[] {
  const runs: number[] = [];
  line.forEach((stone, n) => {
    if (!stone) return;
    if (line[n - 1]) runs[runs.length - 1]!++;
    else runs.push(1);
  });
  return runs.length ? runs : [0];
}

/** Every way the stones of a line can lie, given what is known about it. */
export function waysOf(clue: Clue, known: readonly Known[]): readonly (readonly boolean[])[] {
  if (!clue) return [];
  const runs = clue.filter((run) => run > 0);
  const ways: boolean[][] = [];
  const place = (run: number, from: number, line: readonly boolean[]) => {
    if (run === runs.length) {
      if (known.slice(from).includes('stone')) return;
      ways.push([...line, ...known.slice(from).map(() => false)]);
      return;
    }
    const length = runs[run]!;
    for (let start = from; start + length <= known.length; start++) {
      // Whatever is skipped must not be a stone.
      if (start > from && known[start - 1] === 'stone') break;
      const here = known.slice(start, start + length);
      const after = known[start + length];
      if (here.includes('none') || after === 'stone') continue;
      const next = [...line, ...known.slice(from, start).map(() => false), ...here.map(() => true)];
      if (after === undefined) {
        if (run === runs.length - 1) ways.push(next);
      } else place(run + 1, start + length + 1, [...next, false]);
    }
  };
  place(0, 0, []);
  return ways;
}

/** The squares of a line that can be named for certain now, and could not before. */
export function certainIn(
  clue: Clue,
  known: readonly Known[],
): readonly { readonly at: number; readonly is: 'stone' | 'none' }[] {
  const ways = waysOf(clue, known);
  if (!ways.length) return [];
  return known.flatMap((square, at) => {
    if (square !== 'sand') return [];
    const stones = ways.filter((way) => way[at]).length;
    if (stones && stones < ways.length) return [];
    return [{ at, is: stones ? ('stone' as const) : ('none' as const) }];
  });
}

export interface Clues {
  readonly rows: readonly Clue[];
  readonly columns: readonly Clue[];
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

/** What a line says for certain, as squares of the wall. */
export function readLine(clues: Clues, known: readonly Known[], line: Line) {
  const squares = squaresOf(clues, line);
  return certainIn(
    clueAt(clues, line),
    squares.map((square) => known[square]!),
  ).map(({ at, is }) => ({ square: squares[at]!, is }));
}

export interface Solution {
  readonly known: readonly Known[];
  readonly solved: boolean;
  /** How many lines had to be read before all was clear. */
  readonly reads: number;
  /** How often one has to go round the whole wall. */
  readonly rounds: number;
}
/** Solves a wall the way a child does it: one line at a time, and never by trying out. */
export function solveByLines(clues: Clues): Solution {
  const lines = linesOf(clues);
  let known: readonly Known[] = Array.from(
    { length: clues.rows.length * clues.columns.length },
    () => 'sand' as const,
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
      for (const { square, is } of news) next[square] = is;
      known = next;
    }
  }
  return { known, solved: !known.includes('sand'), reads, rounds };
}
