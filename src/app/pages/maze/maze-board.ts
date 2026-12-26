import { type Random, randomInt } from '../../core/random';

/**
 * The floor of the library: square pieces with ways on them, and shelves where there is no way.
 * Whole lines of it can be pushed. Where somebody stands and where a book lies is the piece it is
 * on, so everything moves along by itself.
 */
export const UP = 1;
export const RIGHT = 2;
export const DOWN = 4;
export const LEFT = 8;
const WAYS = [UP, RIGHT, DOWN, LEFT] as const;

export interface Tile {
  /** Stays the same wherever the piece goes. */
  readonly id: number;
  /** The sides its ways lead to: UP, RIGHT, DOWN and LEFT added up. */
  readonly open: number;
}
/** Somewhere on the edge where a line can be pushed. */
export interface Gate {
  readonly lie: 'row' | 'col';
  readonly line: number;
  /** 1: to the right or to the front, -1: to the left or to the back. */
  readonly way: 1 | -1;
}
export interface Maze {
  readonly size: number;
  /** Row by row. */
  readonly tiles: readonly Tile[];
  /**
   * The loose piece that is pushed in next. Without one a line goes round: what leaves it at one
   * end comes in at the other.
   */
  readonly spare: Tile | null;
  readonly rows: readonly number[];
  readonly cols: readonly number[];
  /** The pieces that people stand on, by their numbers. */
  readonly at: readonly number[];
}

/** A quarter turn to the right, so many times. */
export const turned = (open: number, times: number): number => {
  let now = open;
  for (let n = 0; n < ((times % 4) + 4) % 4; n++) now = ((now << 1) & 15) | (now >> 3);
  return now;
};
/** How often a piece can be turned before it looks the same again. */
export const turnsOf = (open: number): number =>
  [1, 2, 3].find((times) => turned(open, times) === open) ?? 4;

export const cellOf = ({ tiles }: Maze, id: number): number => tiles.findIndex((t) => t.id === id);
/** Where somebody stands. */
export const standsAt = (maze: Maze, who: number): number => cellOf(maze, maze.at[who]!);

export const gatesOf = ({ rows, cols }: Maze): readonly Gate[] => [
  ...rows.flatMap((line) => ([1, -1] as const).map((way): Gate => ({ lie: 'row', line, way }))),
  ...cols.flatMap((line) => ([1, -1] as const).map((way): Gate => ({ lie: 'col', line, way }))),
];
export const sameGate = (a: Gate | null, b: Gate | null): boolean =>
  !!a && !!b && a.lie === b.lie && a.line === b.line && a.way === b.way;
/** Pushing here would undo the push there. */
export const facing = ({ lie, line, way }: Gate): Gate => ({ lie, line, way: way === 1 ? -1 : 1 });

/** The cells of a line, in the order something pushed in here goes through them. */
export function lineOf({ size }: Pick<Maze, 'size'>, { lie, line, way }: Gate): readonly number[] {
  const cells = Array.from({ length: size }, (_, n) =>
    lie === 'row' ? line * size + n : n * size + line,
  );
  return way === 1 ? cells : cells.reverse();
}

/** Pushes a line one place on. The loose piece is turned to the right first, so many times. */
export function push(maze: Maze, gate: Gate, turn = 0): Maze {
  const line = lineOf(maze, gate);
  const out = maze.tiles[line.at(-1)!]!;
  const into = maze.spare ? { ...maze.spare, open: turned(maze.spare.open, turn) } : out;
  const tiles = [...maze.tiles];
  line.forEach((cell, n) => (tiles[cell] = n ? maze.tiles[line[n - 1]!]! : into));
  return {
    ...maze,
    tiles,
    spare: maze.spare && out,
    // Nobody falls out of the library: they hop onto the piece that has just come in.
    at: maze.spare ? maze.at.map((id) => (id === out.id ? into.id : id)) : maze.at,
  };
}
export const walkTo = (maze: Maze, who: number, cell: number): Maze => ({
  ...maze,
  at: maze.at.map((id, n) => (n === who ? maze.tiles[cell]!.id : id)),
});

/** The cells next to this one that a way leads to. */
function nextTo({ size, tiles }: Maze, cell: number): readonly number[] {
  const [row, col] = [Math.floor(cell / size), cell % size];
  const { open } = tiles[cell]!;
  const found: number[] = [];
  if (open & UP && row > 0 && tiles[cell - size]!.open & DOWN) found.push(cell - size);
  if (open & RIGHT && col < size - 1 && tiles[cell + 1]!.open & LEFT) found.push(cell + 1);
  if (open & DOWN && row < size - 1 && tiles[cell + size]!.open & UP) found.push(cell + size);
  if (open & LEFT && col > 0 && tiles[cell - 1]!.open & RIGHT) found.push(cell - 1);
  return found;
}
/** Every cell that can be reached from here on foot, this one first. */
export function reach(maze: Maze, from: number): readonly number[] {
  if (from < 0) return [];
  const seen = [from];
  for (const cell of seen)
    for (const to of nextTo(maze, cell)) if (!seen.includes(to)) seen.push(to);
  return seen;
}
/** The shortest way on foot, with both ends; null when there is none. */
export function wayTo(maze: Maze, from: number, to: number): readonly number[] | null {
  const came = new Map([[from, -1]]);
  for (const cell of came.keys()) {
    if (cell === to) {
      const way = [to];
      while (way[0] !== from) way.unshift(came.get(way[0]!)!);
      return way;
    }
    for (const next of nextTo(maze, cell)) if (!came.has(next)) came.set(next, cell);
  }
  return null;
}

// ---- Thinking ahead ----------------------------------------------------------------------------------

/** Walk there first (or stay), turn the loose piece, then push. */
export interface Step {
  readonly stand: number;
  readonly gate: Gate;
  readonly turn: number;
}
/** Everything somebody can get to with so many pushes, and one of the shortest ways to do it. */
export interface Ahead {
  readonly pushes: number;
  readonly steps: readonly Step[];
}
interface Look {
  /** How many pushes to look ahead. */
  readonly most: number;
  /** They do not walk between the pushes. */
  readonly stays?: boolean;
  /** Not here, for the first push. */
  readonly shut?: Gate | null;
}

/** Which pieces somebody can reach, by their numbers, and how many pushes each takes at least. */
export function lookAhead(
  maze: Maze,
  who: number,
  { most, stays = false, shut = null }: Look,
): ReadonlyMap<number, Ahead> {
  const found = new Map<number, Ahead>();
  const note = (now: Maze, cells: readonly number[], steps: readonly Step[]) => {
    for (const cell of cells) {
      const { id } = now.tiles[cell]!;
      if (!found.has(id)) found.set(id, { pushes: steps.length, steps });
    }
  };
  const gates = gatesOf(maze);
  const seen = new Set<string>();
  const key = (now: Maze, cells: readonly number[]) =>
    `${now.tiles.map(({ id, open }) => `${id}.${open}`).join()}|${now.spare?.open}|${stays ? cells[0] : Math.min(...cells)}`;
  let edge: { now: Maze; steps: readonly Step[] }[] = [{ now: maze, steps: [] }];
  const first = reach(maze, standsAt(maze, who));
  seen.add(key(maze, first));
  note(maze, first, []);
  for (let n = 0; n < most; n++) {
    const next: typeof edge = [];
    for (const { now, steps } of edge) {
      const stands = stays ? [standsAt(now, who)] : reach(now, standsAt(now, who));
      for (const gate of gates) {
        if (!n && sameGate(gate, shut)) continue;
        for (let turn = 0; turn < (now.spare ? turnsOf(now.spare.open) : 1); turn++) {
          const pushed = push(now, gate, turn);
          const done = new Set<number>();
          for (const stand of stands) {
            const id = now.tiles[stand]!.id;
            const fell = pushed.spare?.id === id;
            const there = fell ? lineOf(now, gate)[0]! : cellOf(pushed, id);
            if (done.has(there)) continue;
            const cells = reach(pushed, there);
            for (const cell of stays ? [there] : cells) done.add(cell);
            const name = key(pushed, cells);
            if (seen.has(name)) continue;
            seen.add(name);
            const more = [...steps, { stand, gate, turn }];
            note(pushed, cells, more);
            next.push({ now: walkTo(pushed, who, there), steps: more });
          }
        }
      }
    }
    edge = next;
  }
  return found;
}

// ---- A new library ---------------------------------------------------------------------------------------

const [STRAIGHT, CORNER, FORK, CROSS] = [UP | DOWN, UP | RIGHT, UP | RIGHT | DOWN, 15];
/** Out of ten pieces, so many bend and so many fork; the rest go straight on. */
export interface Mix {
  readonly corners: number;
  readonly forks: number;
}
const COMMON: Mix = { corners: 4, forks: 3 };

export interface Plan {
  readonly size: number;
  readonly rows: readonly number[];
  readonly cols: readonly number[];
  readonly spare: boolean;
  readonly mix?: Mix;
}
export function openMaze(
  { size, rows, cols, spare, mix = COMMON }: Plan,
  random: Random = Math.random,
): Maze {
  const piece = (id: number): Tile => {
    const pick = random() * 10;
    const open =
      pick < mix.corners
        ? CORNER
        : pick < mix.corners + mix.forks
          ? FORK
          : pick > 9.7
            ? CROSS
            : STRAIGHT;
    return { id, open: turned(open, randomInt(random, 0, 3)) };
  };
  return {
    size,
    rows,
    cols,
    tiles: Array.from({ length: size * size }, (_, id) => piece(id)),
    spare: spare ? piece(size * size) : null,
    at: [],
  };
}
export const sidesOf = (open: number): readonly number[] =>
  WAYS.flatMap((way, n) => (open & way ? [n] : []));
