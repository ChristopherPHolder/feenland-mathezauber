/**
 * Meadows on a grid of square tiles: what lies beside what, where the fence stands and what a
 * dragon finds in it. Plain numbers, shared by the orders, the 3D world, the flat scene and the
 * specs.
 *
 * A cell is `row * cols + col`, row 0 at the back. An edge is the side of a cell: first all the
 * sides that run across (`row * cols + col`, for `rows + 1` rows), then all that run up the hill.
 */
export interface Grid {
  readonly cols: number;
  readonly rows: number;
}
export type Cells = readonly number[];
export type Edges = readonly number[];

export const cellAt = ({ cols }: Grid, col: number, row: number): number => row * cols + col;
export const colOf = ({ cols }: Grid, cell: number): number => cell % cols;
export const rowOf = ({ cols }: Grid, cell: number): number => Math.floor(cell / cols);
export const allCells = ({ cols, rows }: Grid): Cells =>
  Array.from({ length: cols * rows }, (_, cell) => cell);

/** The cells that share a side with this one. */
export function neighbours(grid: Grid, cell: number): Cells {
  const col = colOf(grid, cell);
  const row = rowOf(grid, cell);
  const found: number[] = [];
  if (row > 0) found.push(cell - grid.cols);
  if (col < grid.cols - 1) found.push(cell + 1);
  if (row < grid.rows - 1) found.push(cell + grid.cols);
  if (col > 0) found.push(cell - 1);
  return found;
}

// ---- Sides and fences -------------------------------------------------------------------------------

export const edgeCount = ({ cols, rows }: Grid): number => cols * (rows + 1) + (cols + 1) * rows;

/** The four sides of a cell: back, right, front, left. */
export function edgesOf(grid: Grid, cell: number): readonly [number, number, number, number] {
  const { cols, rows } = grid;
  const col = colOf(grid, cell);
  const row = rowOf(grid, cell);
  const up = cols * (rows + 1) + row * (cols + 1) + col;
  return [cell, up + 1, cell + cols, up];
}

export interface EdgePlace {
  /** The middle of the side, in cells from the back left corner of the grid. */
  readonly x: number;
  readonly z: number;
  /** It runs across the hill, or up the hill. */
  readonly across: boolean;
}
export function placeOfEdge({ cols, rows }: Grid, edge: number): EdgePlace {
  const flat = cols * (rows + 1);
  if (edge < flat) return { x: (edge % cols) + 0.5, z: Math.floor(edge / cols), across: true };
  const up = edge - flat;
  return { x: up % (cols + 1), z: Math.floor(up / (cols + 1)) + 0.5, across: false };
}

/**
 * The fence of a meadow: one piece on every side of a tile where the grass ends, round a hole in
 * the middle too. Sides at `open` cells (the pond, where a dragon drinks) get none.
 */
export function fenceOf(grid: Grid, cells: Cells, open: Cells = []): Edges {
  const count = new Map<number, number>();
  for (const cell of cells)
    for (const edge of edgesOf(grid, cell)) count.set(edge, (count.get(edge) ?? 0) + 1);
  const free = new Set(open.flatMap((cell) => [...edgesOf(grid, cell)]));
  return [...count].filter(([edge, sides]) => sides === 1 && !free.has(edge)).map(([edge]) => edge);
}
export const fenceLength = (grid: Grid, cells: Cells): number => fenceOf(grid, cells).length;

/** The pieces a stone wall at the back of the ground stands in for: nobody puts a fence there. */
export const offWall = (grid: Grid, edges: Edges): Edges =>
  edges.filter((edge) => edge >= grid.cols);

// ---- Half tiles -----------------------------------------------------------------------------------------

/**
 * A tile cut from corner to corner, `cell * 4 + corner`. The corner is the one without grass: 0 is
 * at the back on the left, then clockwise.
 */
export const halfCell = (half: number): number => half >> 2;
export const halfCorner = (half: number): 0 | 1 | 2 | 3 => (half % 4) as 0 | 1 | 2 | 3;
/** The two sides of its tile that have no grass; the fence takes the short way between them. */
export function cutSides(grid: Grid, half: number): readonly [number, number] {
  const sides = edgesOf(grid, halfCell(half));
  const corner = halfCorner(half);
  return [sides[(corner + 3) % 4], sides[corner]];
}
/** All the corners that can be cut off this meadow, so that it stays in one piece. */
export function cuttable(grid: Grid, cells: Cells): readonly number[] {
  const rim = new Set(fenceOf(grid, cells));
  return cells.flatMap((cell) => {
    const out = edgesOf(grid, cell).map((edge) => rim.has(edge));
    if (out.every(Boolean)) return [];
    return [0, 1, 2, 3]
      .filter((corner) => out[corner] && out[(corner + 3) % 4])
      .map((corner) => cell * 4 + corner);
  });
}
/** How much grass there is, with two halves to a tile. */
export const grassIn = (cells: Cells, halves: readonly number[] = []): number =>
  cells.length - halves.length / 2;

/** The same meadow on the other side of a line down the middle of the ground, or across it. */
export function mirrored(grid: Grid, cells: Cells, line: 'up' | 'across'): Cells {
  return cells
    .map((cell) => {
      const col = colOf(grid, cell);
      const row = rowOf(grid, cell);
      return line === 'up'
        ? cellAt(grid, grid.cols - 1 - col, row)
        : cellAt(grid, col, grid.rows - 1 - row);
    })
    .sort((a, b) => a - b);
}
/** Every side twice as long: each tile becomes a square of four. */
export function doubled(grid: Grid, cells: Cells): { readonly grid: Grid; readonly cells: Cells } {
  const big: Grid = { cols: grid.cols * 2, rows: grid.rows * 2 };
  return {
    grid: big,
    cells: cells.flatMap((cell) =>
      rectCells(big, { col: colOf(grid, cell) * 2, row: rowOf(grid, cell) * 2, wide: 2, high: 2 }),
    ),
  };
}

/** The same pieces, in the order somebody walks past them. */
export function walkOrder(grid: Grid, edges: Edges): Edges {
  const left = new Set(edges);
  const corners = (edge: number): readonly string[] => {
    const { x, z, across } = placeOfEdge(grid, edge);
    return across ? [`${x - 0.5},${z}`, `${x + 0.5},${z}`] : [`${x},${z - 0.5}`, `${x},${z + 0.5}`];
  };
  const walked: number[] = [];
  while (left.size) {
    let edge: number | undefined = Math.min(...left);
    let end = corners(edge)[1];
    while (edge !== undefined) {
      walked.push(edge);
      left.delete(edge);
      const here = end;
      edge = [...left].find((next) => corners(next).includes(here));
      if (edge !== undefined) {
        const [a, b] = corners(edge);
        end = a === here ? b : a;
      }
    }
  }
  return walked;
}

// ---- What a meadow is like ----------------------------------------------------------------------------

/** The pieces of a meadow a dragon can walk through, biggest first. A corner is no way across. */
export function partsOf(grid: Grid, cells: Cells): readonly Cells[] {
  const left = new Set(cells);
  const parts: number[][] = [];
  for (const start of cells) {
    if (!left.delete(start)) continue;
    const part = [start];
    for (let at = 0; at < part.length; at++)
      for (const next of neighbours(grid, part[at])) if (left.delete(next)) part.push(next);
    parts.push(part);
  }
  return parts.sort((a, b) => b.length - a.length);
}
export const isOne = (grid: Grid, cells: Cells): boolean =>
  cells.length > 0 && partsOf(grid, cells).length === 1;

/** Whether two parts meet at a corner and nowhere else. */
export function cornerOnly(grid: Grid, cells: Cells): boolean {
  const parts = partsOf(grid, cells);
  if (parts.length < 2) return false;
  return parts.some((part, n) =>
    parts
      .slice(n + 1)
      .some((other) =>
        part.some((a) =>
          other.some(
            (b) =>
              Math.abs(colOf(grid, a) - colOf(grid, b)) === 1 &&
              Math.abs(rowOf(grid, a) - rowOf(grid, b)) === 1,
          ),
        ),
      ),
  );
}

export interface Box {
  readonly col: number;
  readonly row: number;
  readonly wide: number;
  readonly high: number;
}
export function boxOf(grid: Grid, cells: Cells): Box {
  const cols = cells.map((cell) => colOf(grid, cell));
  const rows = cells.map((cell) => rowOf(grid, cell));
  const col = Math.min(...cols);
  const row = Math.min(...rows);
  return { col, row, wide: Math.max(...cols) - col + 1, high: Math.max(...rows) - row + 1 };
}
export function isRectangle(grid: Grid, cells: Cells): boolean {
  if (!cells.length) return false;
  const { wide, high } = boxOf(grid, cells);
  return wide * high === cells.length;
}
export const rectCells = (grid: Grid, { col, row, wide, high }: Box): Cells =>
  Array.from({ length: wide * high }, (_, n) =>
    cellAt(grid, col + (n % wide), row + Math.floor(n / wide)),
  );

/** Whether bare ground lies inside the meadow, with grass or a thing all round it. */
export const hasHole = (grid: Grid, cells: Cells): boolean => inside(grid, cells).length > 0;
/** The ponds of a finished meadow: what lies in the middle of its grass is water. */
export const pondsIn = (grid: Grid, cells: Cells): readonly Box[] =>
  partsOf(grid, inside(grid, cells)).map((part) => boxOf(grid, part));
/** The fence of a finished meadow; the dragon can always reach its pond. */
export function homeFence(grid: Grid, cells: Cells, halves: readonly number[] = []): Edges {
  const fence = fenceOf(grid, cells, inside(grid, cells));
  // Along a slanted corner the fence goes straight across, which the scenes draw by themselves.
  const cut = new Set(halves.flatMap((half) => [...cutSides(grid, half)]));
  return cut.size ? fence.filter((edge) => !cut.has(edge)) : fence;
}
/** How much grass and how many pieces of fence a finished meadow has. */
export const homeNumbers = (
  home: Grid & { readonly cells: Cells; readonly halves?: readonly number[] },
): { readonly n: number; readonly f: number } => ({
  n: grassIn(home.cells, home.halves),
  f: homeFence(home, home.cells, home.halves).length + (home.halves?.length ?? 0),
});
function inside(grid: Grid, cells: Cells): Cells {
  const grass = new Set(cells);
  const outside = new Set<number>();
  const rim = allCells(grid).filter((cell) => {
    const col = colOf(grid, cell);
    const row = rowOf(grid, cell);
    return (
      !grass.has(cell) && (col === 0 || row === 0 || col === grid.cols - 1 || row === grid.rows - 1)
    );
  });
  const queue = [...rim];
  rim.forEach((cell) => outside.add(cell));
  for (const cell of queue)
    for (const next of neighbours(grid, cell))
      if (!grass.has(next) && !outside.has(next)) {
        outside.add(next);
        queue.push(next);
      }
  return allCells(grid).filter((cell) => !grass.has(cell) && !outside.has(cell));
}

/** How long a run has to be, in tiles in a line. */
export const RUN = 5;
/** The longest line of tiles, across or up the hill. */
export function longestRun(grid: Grid, cells: Cells): Cells {
  const grass = new Set(cells);
  let best: Cells = [];
  for (const cell of cells) {
    for (const [step, room] of [
      [1, grid.cols - colOf(grid, cell)],
      [grid.cols, grid.rows - rowOf(grid, cell)],
    ]) {
      const line: number[] = [];
      for (let n = 0; n < room && grass.has(cell + n * step); n++) line.push(cell + n * step);
      if (line.length > best.length) best = line;
    }
  }
  return best;
}
/** A square of 2 by 2 tiles, or nothing. */
export function nestIn(grid: Grid, cells: Cells): Cells {
  const grass = new Set(cells);
  for (const cell of cells) {
    if (colOf(grid, cell) === grid.cols - 1) continue;
    const square = [cell, cell + 1, cell + grid.cols, cell + grid.cols + 1];
    if (square.every((other) => grass.has(other))) return square;
  }
  return [];
}
/** The tiles with fence on three sides: a place to hide in. */
export function nooksIn(grid: Grid, cells: Cells): Cells {
  const grass = new Set(cells);
  if (cells.length < 3) return [];
  return cells.filter(
    (cell) => neighbours(grid, cell).filter((next) => grass.has(next)).length === 1,
  );
}
/** Whether there is grass on every side of these cells (the pond). */
export function isRinged(grid: Grid, cells: Cells, pond: Cells): boolean {
  const grass = new Set(cells);
  return pond.every((cell) =>
    neighbours(grid, cell).every((next) => grass.has(next) || pond.includes(next)),
  );
}

/** A straight side of a meadow, for the number that stands beside it. */
export interface Side {
  readonly edges: Edges;
  readonly length: number;
  /** The middle of the side, in cells, and the way out of the meadow from there. */
  readonly x: number;
  readonly z: number;
  readonly out: readonly [number, number];
}
/** The straight sides of a meadow without holes, each once. */
export function sidesOf(grid: Grid, cells: Cells): readonly Side[] {
  const grass = new Set(cells);
  const lines = new Map<string, { edge: number; at: number }[]>();
  for (const cell of cells) {
    const sides = edgesOf(grid, cell);
    const col = colOf(grid, cell);
    const row = rowOf(grid, cell);
    const beside = [
      row > 0 ? cell - grid.cols : -1,
      col < grid.cols - 1 ? cell + 1 : -1,
      row < grid.rows - 1 ? cell + grid.cols : -1,
      col > 0 ? cell - 1 : -1,
    ];
    beside.forEach((next, side) => {
      if (next >= 0 && grass.has(next)) return;
      const key = `${side}:${side % 2 ? col : row}`;
      const line = lines.get(key) ?? [];
      line.push({ edge: sides[side], at: side % 2 ? row : col });
      lines.set(key, line);
    });
  }
  const OUT = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ] as const;
  const found: Side[] = [];
  for (const [key, line] of lines) {
    const side = Number(key[0]);
    line.sort((a, b) => a.at - b.at);
    let start = 0;
    for (let n = 1; n <= line.length; n++) {
      if (n < line.length && line[n].at === line[n - 1].at + 1) continue;
      const edges = line.slice(start, n).map(({ edge }) => edge);
      const places = edges.map((edge) => placeOfEdge(grid, edge));
      found.push({
        edges,
        length: edges.length,
        x: places.reduce((sum, { x }) => sum + x, 0) / edges.length,
        z: places.reduce((sum, { z }) => sum + z, 0) / edges.length,
        out: OUT[side],
      });
      start = n;
    }
  }
  return found;
}

/**
 * The straight sides one after the other, clockwise from the back left corner, each with the way it
 * goes: 0 to the right, 1 to the front, 2 to the left, 3 to the back.
 */
export function sidesInTurn(
  grid: Grid,
  cells: Cells,
): readonly { readonly way: 0 | 1 | 2 | 3; readonly length: number }[] {
  const left = sidesOf(grid, cells).map(({ x, z, out, length }) => {
    const way = (out[1] < 0 ? 0 : out[0] > 0 ? 1 : out[1] > 0 ? 2 : 3) as 0 | 1 | 2 | 3;
    const [dx, dz] = [[1, 0, -1, 0][way] * (length / 2), [0, 1, 0, -1][way] * (length / 2)];
    return { way, length, from: `${x - dx}|${z - dz}`, to: `${x + dx}|${z + dz}`, x, z };
  });
  const first = left
    .filter(({ way }) => way === 0)
    .reduce((a, b) => (b.z < a.z || (b.z === a.z && b.x < a.x) ? b : a));
  const walk = [first];
  while (walk.length < left.length) {
    const last = walk[walk.length - 1];
    const next = left.filter((side) => !walk.includes(side) && side.from === last.to);
    if (!next.length) break;
    // Where two corners touch, the way stays with its own tile: a turn to the right.
    walk.push(next.find(({ way }) => way === (last.way + 1) % 4) ?? next[0]);
  }
  return walk.map(({ way, length }) => ({ way, length }));
}

/** A meadow cut out of its ground, for the hillside: its own small grid, starting at its corner. */
export function trimmed(grid: Grid, cells: Cells): { readonly grid: Grid; readonly cells: Cells } {
  const { col, row, wide, high } = boxOf(grid, cells);
  const small: Grid = { cols: wide, rows: high };
  return {
    grid: small,
    cells: cells
      .map((cell) => cellAt(small, colOf(grid, cell) - col, rowOf(grid, cell) - row))
      .sort((a, b) => a - b),
  };
}

/** The same shape, turned or mirrored, has the same key. */
export function shapeKey(grid: Grid, cells: Cells): string {
  const points = cells.map((cell) => [colOf(grid, cell), rowOf(grid, cell)] as const);
  const keys: string[] = [];
  for (const [xx, xz, zx, zz] of [
    [1, 0, 0, 1],
    [-1, 0, 0, 1],
    [1, 0, 0, -1],
    [-1, 0, 0, -1],
    [0, 1, 1, 0],
    [0, -1, 1, 0],
    [0, 1, -1, 0],
    [0, -1, -1, 0],
  ]) {
    const turned = points.map(([x, z]) => [x * xx + z * xz, x * zx + z * zz] as const);
    const left = Math.min(...turned.map(([x]) => x));
    const top = Math.min(...turned.map(([, z]) => z));
    keys.push(
      turned
        .map(([x, z]) => `${x - left},${z - top}`)
        .sort()
        .join(' '),
    );
  }
  return keys.sort()[0];
}
