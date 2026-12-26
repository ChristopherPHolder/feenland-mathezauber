/**
 * The geometry behind the Glass Workshop, as plain functions: mirror windows on a grid, glass
 * pieces made of quarter cells that turn, flip and snap into an outline, and crystal towers of
 * cubes with their plans and views. Nothing here knows about Angular or Three.js.
 */

// ---- Mirror windows ---------------------------------------------------------------------------

/** Where the mirror runs: down the middle, across the middle, or corner to corner. */
export type MirrorLine = 'vertical' | 'horizontal' | 'diagonal';

/**
 * A stained-glass window on a grid, row by row from the top left. Each cell holds a glass colour
 * (1 to 5) or 0 for clear glass.
 */
export interface GlassGrid {
  readonly w: number;
  readonly h: number;
  readonly cells: readonly number[];
}

export interface MirrorWindow extends GlassGrid {
  readonly line: MirrorLine;
}

/** The cell a cell's mirror image lands on. */
export function mirrorIndex(grid: Pick<GlassGrid, 'w' | 'h'>, line: MirrorLine, index: number) {
  const row = Math.floor(index / grid.w);
  const col = index % grid.w;
  if (line === 'vertical') return row * grid.w + (grid.w - 1 - col);
  if (line === 'horizontal') return (grid.h - 1 - row) * grid.w + col;
  return col * grid.w + row;
}

/**
 * Whether a cell is on the side Iris already made. The child glazes the other side: the right
 * of a vertical line, the bottom (the lake) of a horizontal one, and below a diagonal one,
 * whose own cells sit on the line and come made.
 */
export function isGiven(grid: Pick<GlassGrid, 'w' | 'h'>, line: MirrorLine, index: number) {
  const row = Math.floor(index / grid.w);
  const col = index % grid.w;
  if (line === 'vertical') return col < grid.w / 2;
  if (line === 'horizontal') return row < grid.h / 2;
  return col >= row;
}

/** Whether a grid is the same on both sides of a line. A diagonal needs a square grid. */
export function isSymmetric(grid: GlassGrid, line: MirrorLine): boolean {
  if (line === 'diagonal' && grid.w !== grid.h) return false;
  return grid.cells.every((cell, index) => grid.cells[mirrorIndex(grid, line, index)] === cell);
}

/** Every line a grid is symmetric about. */
export function symmetryLines(grid: GlassGrid): MirrorLine[] {
  return (['vertical', 'horizontal', 'diagonal'] as const).filter((line) =>
    isSymmetric(grid, line),
  );
}

/** The window as it reaches the child: the made half, and clear glass on the other side. */
export function halfWindow(window: MirrorWindow): number[] {
  return window.cells.map((cell, index) => (isGiven(window, window.line, index) ? cell : 0));
}

/** The cells the child glazes. */
export function paintCells(window: MirrorWindow): number[] {
  return window.cells.map((_, index) => index).filter((i) => !isGiven(window, window.line, i));
}

/** How many cells on the child's side differ from the mirror image of the made side. */
export function mirrorMistakes(window: MirrorWindow, painted: readonly number[]): number {
  return paintCells(window).filter(
    (index) => painted[index] !== window.cells[mirrorIndex(window, window.line, index)],
  ).length;
}

/** The colours a window uses, in order, so the palette only offers those. */
export function windowColours(grid: GlassGrid): number[] {
  return [...new Set(grid.cells.filter((cell) => cell > 0))].sort((a, b) => a - b);
}

/** Reads a window drawn as text: one string per row, `.` for clear glass, `a`–`e` for colours. */
export function parseGrid(rows: readonly string[]): GlassGrid {
  const w = rows[0].length;
  const cells = rows.flatMap((row) =>
    [...row].map((ch) => (ch === '.' ? 0 : ch.charCodeAt(0) - 96)),
  );
  return { w, h: rows.length, cells };
}

// ---- Glass pieces -----------------------------------------------------------------------------

/**
 * A quarter of a grid cell: the cell split by both diagonals into four triangles, the one at the
 * top (0), right (1), bottom (2) or left (3). Every glass piece is made of these, so a piece that
 * turns by a quarter or flips over still lies on the grid. Grid y runs downwards.
 */
export type Quarter = readonly [x: number, y: number, q: number];

export type PieceKind = 'square' | 'small' | 'medium' | 'big' | 'para' | 'rect';

/** The shape family a child names: the parallelogram leans, the rectangle is two squares long. */
export type ShapeName = 'triangle' | 'square' | 'parallelogram' | 'rectangle';

const whole = (x: number, y: number): Quarter[] => [0, 1, 2, 3].map((q) => [x, y, q] as const);

/** Each piece in its home pose. Triangles have their right angle at the bottom left. */
export const PIECE_SHAPES: Readonly<Record<PieceKind, readonly Quarter[]>> = {
  square: whole(0, 0),
  // Half a cell: legs of 1.
  small: [
    [0, 0, 3],
    [0, 0, 2],
  ],
  // Long side of 2 along the bottom, the point in the middle of the top.
  medium: [
    [0, 0, 1],
    [0, 0, 2],
    [1, 0, 3],
    [1, 0, 2],
  ],
  // Half of a 2 × 2 square: legs of 2.
  big: [[0, 0, 3], [0, 0, 2], ...whole(0, 1), [1, 1, 3], [1, 1, 2]],
  // Leans to the right: a half cell, then a half cell above the next one.
  para: [
    [0, 0, 1],
    [0, 0, 2],
    [1, 0, 0],
    [1, 0, 3],
  ],
  rect: [...whole(0, 0), ...whole(1, 0)],
};

export const SHAPE_NAMES: Readonly<Record<PieceKind, ShapeName>> = {
  square: 'square',
  small: 'triangle',
  medium: 'triangle',
  big: 'triangle',
  para: 'parallelogram',
  rect: 'rectangle',
};

/** How a piece lies: turned clockwise by quarters, and flipped over left to right first. */
export interface Pose {
  readonly turn: number;
  readonly flip: boolean;
}

export const HOME: Pose = { turn: 0, flip: false };

/** Moves a shape so its top-left corner is at 0, 0, sorted so equal shapes compare equal. */
export function normalize(quarters: readonly Quarter[]): Quarter[] {
  const minX = Math.min(...quarters.map((q) => q[0]));
  const minY = Math.min(...quarters.map((q) => q[1]));
  return quarters
    .map(([x, y, q]) => [x - minX, y - minY, q] as const)
    .sort((a, b) => a[1] - b[1] || a[0] - b[0] || a[2] - b[2]);
}

/** The piece's quarters in a pose, with its top-left corner at 0, 0. */
export function shapeOf(kind: PieceKind, pose: Pose): Quarter[] {
  let quarters = PIECE_SHAPES[kind].map((q) => [...q] as unknown as Quarter);
  // Flip left to right: x mirrors, left and right quarters swap.
  if (pose.flip) quarters = quarters.map(([x, y, q]) => [-x - 1, y, q % 2 ? 4 - q : q] as const);
  // A clockwise quarter turn on a y-down grid: (x, y) → (−y − 1, x), and top becomes right.
  for (let i = 0; i < ((pose.turn % 4) + 4) % 4; i++)
    quarters = quarters.map(([x, y, q]) => [-y - 1, x, (q + 1) % 4] as const);
  return normalize(quarters);
}

export const turnPose = (pose: Pose): Pose => ({ ...pose, turn: (pose.turn + 1) % 4 });
/** Flipping over keeps the piece where it is and mirrors it left to right. */
export const flipPose = (pose: Pose): Pose => ({ turn: (4 - pose.turn) % 4, flip: !pose.flip });

export const quarterKey = (x: number, y: number, q: number) => `${x},${y},${q}`;

/** The size of a shape in cells. */
export function shapeSize(quarters: readonly Quarter[]) {
  return {
    w: Math.max(...quarters.map((q) => q[0])) + 1,
    h: Math.max(...quarters.map((q) => q[1])) + 1,
  };
}

/** A piece set into the outline at a cell offset. */
export interface Placement {
  readonly kind: PieceKind;
  readonly pose: Pose;
  readonly x: number;
  readonly y: number;
}

export function placedQuarters(piece: Placement): Quarter[] {
  return shapeOf(piece.kind, piece.pose).map(([x, y, q]) => [x + piece.x, y + piece.y, q] as const);
}

/** The keys of every quarter a set of placed pieces covers. */
export function coverOf(pieces: readonly Placement[]): Set<string> {
  return new Set(pieces.flatMap(placedQuarters).map(([x, y, q]) => quarterKey(x, y, q)));
}

/** Whether a piece lies wholly inside the outline without covering a placed piece. */
export function fits(
  outline: ReadonlySet<string>,
  taken: ReadonlySet<string>,
  piece: Placement,
): boolean {
  return placedQuarters(piece).every(([x, y, q]) => {
    const key = quarterKey(x, y, q);
    return outline.has(key) && !taken.has(key);
  });
}

/** How far, in cells, a dropped piece may be from a place it fits and still snap in. */
export const SNAP = 0.85;

/**
 * Where a piece dropped with its top-left corner at a fractional cell position snaps to: the
 * nearest whole-cell spot where it fits, if one is close enough; otherwise null and it bounces.
 */
export function snap(
  outline: ReadonlySet<string>,
  taken: ReadonlySet<string>,
  kind: PieceKind,
  pose: Pose,
  fx: number,
  fy: number,
): { x: number; y: number } | null {
  const spots: { x: number; y: number; d: number }[] = [];
  for (let x = Math.floor(fx) - 1; x <= Math.ceil(fx) + 1; x++)
    for (let y = Math.floor(fy) - 1; y <= Math.ceil(fy) + 1; y++)
      spots.push({ x, y, d: Math.hypot(x - fx, y - fy) });
  spots.sort((a, b) => a.d - b.d);
  const spot = spots.find(
    (s) => s.d <= SNAP && fits(outline, taken, { kind, pose, x: s.x, y: s.y }),
  );
  return spot ? { x: spot.x, y: spot.y } : null;
}

/** The bounding box of an outline, in cells. */
export function outlineBox(outline: ReadonlySet<string>) {
  const cells = [...outline].map((key) => key.split(',').map(Number));
  return {
    w: Math.max(...cells.map((c) => c[0])) + 1,
    h: Math.max(...cells.map((c) => c[1])) + 1,
  };
}

/** The distinct poses of a piece: a square has one, the parallelogram four. */
export function distinctPoses(kind: PieceKind, flips = true): Pose[] {
  const seen = new Set<string>();
  const poses: Pose[] = [];
  for (const flip of flips ? [false, true] : [false])
    for (let turn = 0; turn < 4; turn++) {
      const key = JSON.stringify(shapeOf(kind, { turn, flip }));
      if (seen.has(key)) continue;
      seen.add(key);
      poses.push({ turn, flip });
    }
  return poses;
}

/** Whether a piece fits anywhere in the outline's free part in this pose. */
export function fitsSomewhere(
  outline: ReadonlySet<string>,
  taken: ReadonlySet<string>,
  kind: PieceKind,
  pose: Pose,
): boolean {
  const box = outlineBox(outline);
  for (let x = -1; x <= box.w; x++)
    for (let y = -1; y <= box.h; y++) if (fits(outline, taken, { kind, pose, x, y })) return true;
  return false;
}

/**
 * The rule a child needs after a piece bounced: it would fit after turning, only after
 * flipping, or it fits in this pose and just needs another spot. Never where it goes.
 */
export function pieceAdvice(
  outline: ReadonlySet<string>,
  taken: ReadonlySet<string>,
  kind: PieceKind,
  pose: Pose,
): 'spot' | 'turn' | 'flip' | 'stuck' {
  if (fitsSomewhere(outline, taken, kind, pose)) return 'spot';
  const same = (p: Pose) => JSON.stringify(shapeOf(kind, p));
  const turns = [1, 2, 3].map((n) => ({ turn: (pose.turn + n) % 4, flip: pose.flip }));
  if (turns.some((p) => same(p) !== same(pose) && fitsSomewhere(outline, taken, kind, p)))
    return 'turn';
  const flipped = flipPose(pose);
  const flips = [0, 1, 2, 3].map((n) => ({ turn: (flipped.turn + n) % 4, flip: flipped.flip }));
  if (flips.some((p) => fitsSomewhere(outline, taken, kind, p))) return 'flip';
  return 'stuck';
}

/**
 * The outline's edge as line segments in cell units: every side of a covered quarter that no
 * other covered quarter shares.
 */
export function outlineEdges(cover: ReadonlySet<string>): [number, number, number, number][] {
  const edges: [number, number, number, number][] = [];
  for (const key of cover) {
    const [x, y, q] = key.split(',').map(Number);
    const cx = x + 0.5;
    const cy = y + 0.5;
    // The outer side of the quarter, and the neighbouring cell's quarter that shares it.
    const outer: Record<number, [number, number, number, number, string]> = {
      0: [x, y, x + 1, y, quarterKey(x, y - 1, 2)],
      1: [x + 1, y, x + 1, y + 1, quarterKey(x + 1, y, 3)],
      2: [x + 1, y + 1, x, y + 1, quarterKey(x, y + 1, 0)],
      3: [x, y + 1, x, y, quarterKey(x - 1, y, 1)],
    };
    const [x1, y1, x2, y2, across] = outer[q];
    if (!cover.has(across)) edges.push([x1, y1, x2, y2]);
    // The two diagonal sides, shared with the quarters before and after it in the same cell.
    for (const [other, px, py] of [
      [(q + 3) % 4, x1, y1],
      [(q + 1) % 4, x2, y2],
    ] as const)
      if (!cover.has(quarterKey(x, y, other))) edges.push([px, py, cx, cy]);
  }
  return edges;
}

/** The triangle of a quarter as three corner points, in cell units. */
export function quarterPoints([x, y, q]: Quarter): [number, number][] {
  const corners: [number, number][] = [
    [x, y],
    [x + 1, y],
    [x + 1, y + 1],
    [x, y + 1],
  ];
  return [corners[q], corners[(q + 1) % 4], [x + 0.5, y + 0.5]];
}

/** One SVG path that fills a shape, made of its quarter triangles. */
export function shapePath(quarters: readonly Quarter[], scale = 1, dx = 0, dy = 0): string {
  return quarters
    .map(
      (quarter) =>
        'M' +
        quarterPoints(quarter)
          .map(([px, py]) => `${round(px * scale + dx)} ${round(py * scale + dy)}`)
          .join('L') +
        'Z',
    )
    .join('');
}

/** One SVG path for the edges of a cover. */
export function edgePath(cover: ReadonlySet<string>, scale = 1, dx = 0, dy = 0): string {
  return outlineEdges(cover)
    .map(
      ([x1, y1, x2, y2]) =>
        `M${round(x1 * scale + dx)} ${round(y1 * scale + dy)}L${round(x2 * scale + dx)} ${round(y2 * scale + dy)}`,
    )
    .join('');
}

const round = (n: number) => Math.round(n * 100) / 100;

// ---- Crystal towers ---------------------------------------------------------------------------

/**
 * A tower of crystal cubes on a small plate, as the number of cubes stacked on each square,
 * row by row from the back row to the front row, left to right.
 */
export interface Tower {
  readonly w: number;
  readonly d: number;
  readonly heights: readonly number[];
}

/** Which way a picture looks at the tower. */
export type ViewSide = 'top' | 'front' | 'side';

export const cubeCount = (tower: Tower) => tower.heights.reduce((sum, h) => sum + h, 0);

/** The glass box a tower stands in: its plate, as tall as its tallest stack, every square full. */
export function fullBox(tower: Tower): Tower {
  const top = Math.max(...tower.heights);
  return { ...tower, heights: tower.heights.map(() => top) };
}

/** Cubes missing until the box is full. */
export const missingCubes = (tower: Tower) => cubeCount(fullBox(tower)) - cubeCount(tower);

/**
 * The cubes a child can see from the usual corner (front, right, above): a cube is hidden when
 * cubes stand on it and in front of it and to its right, so no face of it shows.
 */
export function visibleCubes(tower: Tower): number {
  const at = (x: number, z: number) =>
    x < 0 || z < 0 || x >= tower.w || z >= tower.d ? 0 : tower.heights[z * tower.w + x];
  let seen = 0;
  for (let z = 0; z < tower.d; z++)
    for (let x = 0; x < tower.w; x++)
      for (let y = 0; y < at(x, z); y++)
        if (y === at(x, z) - 1 || at(x, z + 1) <= y || at(x + 1, z) <= y) seen++;
  return seen;
}

/**
 * A picture of a tower from one side, as columns of squares: from above, each square of the
 * plate is 1 when a cube stands on it; from the front or the side, each column is the tallest
 * stack in that line. `w` is how many columns it has across, `h` how many rows it is tall.
 */
export interface TowerPicture {
  readonly side: ViewSide;
  readonly w: number;
  readonly h: number;
  /** Row-major from the top; 1 for a square drawn. */
  readonly cells: readonly number[];
}

export function towerView(tower: Tower, side: ViewSide): TowerPicture {
  const at = (x: number, z: number) => tower.heights[z * tower.w + x];
  if (side === 'top')
    return {
      side,
      w: tower.w,
      h: tower.d,
      cells: tower.heights.map((height) => (height > 0 ? 1 : 0)),
    };
  // Front: columns left to right. Side, from the right: the front row shows on the left.
  const stacks =
    side === 'front'
      ? Array.from({ length: tower.w }, (_, x) =>
          Math.max(...Array.from({ length: tower.d }, (__, z) => at(x, z))),
        )
      : Array.from({ length: tower.d }, (_, i) =>
          Math.max(...Array.from({ length: tower.w }, (__, x) => at(x, tower.d - 1 - i))),
        );
  return stackPicture(side, stacks);
}

/** A front or side picture from the height of each column. */
export function stackPicture(side: ViewSide, stacks: readonly number[]): TowerPicture {
  const h = Math.max(1, ...stacks);
  const cells: number[] = [];
  for (let row = 0; row < h; row++)
    for (const stack of stacks) cells.push(stack >= h - row ? 1 : 0);
  return { side, w: stacks.length, h, cells };
}

export const pictureKey = (picture: TowerPicture) =>
  `${picture.w}x${picture.h}:${picture.cells.join('')}`;

/** A tower turned a quarter clockwise as seen from above, so a child can look from another side. */
export function turnTower(tower: Tower): Tower {
  const heights: number[] = [];
  // Seen from above with the front at the bottom: the left column becomes the back row.
  for (let z = 0; z < tower.w; z++)
    for (let x = 0; x < tower.d; x++) heights.push(tower.heights[(tower.d - 1 - x) * tower.w + z]);
  return { w: tower.d, d: tower.w, heights };
}

export const sameTower = (a: Tower, b: Tower) =>
  a.w === b.w && a.d === b.d && a.heights.every((h, i) => h === b.heights[i]);

/** Reads a plan written as rows of digits from the back row to the front row. */
export function parseTower(rows: readonly string[]): Tower {
  return { w: rows[0].length, d: rows.length, heights: rows.flatMap((r) => [...r].map(Number)) };
}

// ---- Outlines and solving ---------------------------------------------------------------------

/**
 * Reads an outline drawn as text, one character per cell: `#` a whole cell, `.` none, and half
 * cells by the corner their right angle sits in: `L` bottom left, `J` bottom right, `F` top
 * left, `7` top right.
 */
export function parseOutline(rows: readonly string[]): Set<string> {
  const halves: Record<string, readonly number[]> = {
    '#': [0, 1, 2, 3],
    L: [3, 2],
    J: [1, 2],
    F: [0, 3],
    '7': [0, 1],
  };
  const cover = new Set<string>();
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      for (const q of halves[ch] ?? []) cover.add(quarterKey(x, y, q));
    }),
  );
  return cover;
}

/**
 * One way to lay the pieces so they fill the outline exactly, or null if there is none. Tries
 * the first empty quarter with every piece and pose, so it finishes quickly for seven pieces.
 */
export function solve(
  outline: ReadonlySet<string>,
  kinds: readonly PieceKind[],
  taken: ReadonlySet<string> = new Set(),
): Placement[] | null {
  const order = [...outline].sort((a, b) => {
    const [ax, ay, aq] = a.split(',').map(Number);
    const [bx, by, bq] = b.split(',').map(Number);
    return ay - by || ax - bx || aq - bq;
  });
  const area = kinds.reduce((sum, kind) => sum + PIECE_SHAPES[kind].length, 0);
  if (area !== outline.size - taken.size) return null;
  const poses = new Map(kinds.map((kind) => [kind, distinctPoses(kind)]));
  const step = (filled: Set<string>, left: PieceKind[]): Placement[] | null => {
    const first = order.find((key) => !filled.has(key));
    if (!first) return [];
    const [fx, fy, fq] = first.split(',').map(Number);
    const tried = new Set<PieceKind>();
    for (let i = 0; i < left.length; i++) {
      const kind = left[i];
      if (tried.has(kind)) continue;
      tried.add(kind);
      for (const pose of poses.get(kind)!) {
        for (const [qx, qy, qq] of shapeOf(kind, pose)) {
          if (qq !== fq) continue;
          const piece = { kind, pose, x: fx - qx, y: fy - qy };
          if (!fits(outline, filled, piece)) continue;
          const next = new Set(filled);
          for (const [x, y, q] of placedQuarters(piece)) next.add(quarterKey(x, y, q));
          const rest = step(next, [...left.slice(0, i), ...left.slice(i + 1)]);
          if (rest) return [piece, ...rest];
        }
      }
    }
    return null;
  };
  return step(new Set(taken), [...kinds]);
}
