import {
  type Board,
  type Cell,
  mirrorCells,
  type Setting,
  settingOf,
  STEP,
  type Sun,
} from './ray-optics';

/** How steeply the picture looks down into the palace. */
export const PITCH = (57 * Math.PI) / 180;
/** A place that is as deep as it is wide looks this much lower. */
export const FLAT = Math.sin(PITCH);

export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface RayLayout {
  readonly width: number;
  readonly height: number;
  /** How wide a cell is, in pixels. */
  readonly unit: number;
  /** The middle of a cell on the floor, in pixels. */
  readonly place: (cell: Cell) => Point;
  /** The hall has been laid on its side: right is down, and down is right. */
  readonly turned: boolean;
  readonly cols: number;
  readonly rows: number;
  /** Free of the time track. */
  readonly top: number;
}
/** The walls round the hall, in cells: beside it, behind it (they stand up) and in front. */
export const EDGE = { side: 0.62, back: 1.05, front: 0.74 } as const;

/** Windows that are to be tapped need room for the sun over them. */
const edgeOf = ({ kind }: Board) =>
  kind === 'gate' ? { back: EDGE.back + 0.5, front: EDGE.front + 0.35 } : EDGE;

export function rayLayout(
  w: number,
  h: number,
  board: Board,
  { timed = false }: { readonly timed?: boolean } = {},
): RayLayout {
  const width = w || 640;
  const height = h || 480;
  const top = timed ? 56 : 4;
  const free = height - top - 4;
  const { back, front } = edgeOf(board);
  const size = (cols: number, rows: number) =>
    Math.min(width / (cols + EDGE.side * 2), free / (rows * FLAT + back + front * FLAT), 140);
  const turned = size(board.rows, board.cols) > size(board.cols, board.rows) * 1.02;
  const [cols, rows] = turned ? [board.rows, board.cols] : [board.cols, board.rows];
  const unit = size(cols, rows);
  const left = (width - unit * cols) / 2;
  const tall = unit * (rows * FLAT + back + front * FLAT);
  const first = top + (free - tall) / 2 + unit * back;
  return {
    width,
    height,
    unit,
    turned,
    cols,
    rows,
    top,
    place: ({ x, y }) => {
      const [across, down] = turned ? [y, x] : [x, y];
      return { x: left + unit * (across + 0.5), y: first + unit * FLAT * (down + 0.5) };
    },
  };
}

/** Where the gate of a window is: in the wall, just outside its cell. */
export const gateCell = ({ x, y, way }: Sun): Cell => {
  const [dx, dy] = STEP[way];
  return { x: x - dx * 0.77, y: y - dy * 0.77 };
};
export interface Target extends Cell {
  readonly kind: 'mirror' | 'stand' | 'statue' | 'gate';
  readonly n: number;
}
/** What a child can tap in this hall now. */
export function targetsOf(board: Board, now: Setting = settingOf(board)): readonly Target[] {
  const all = (kind: Target['kind'], cells: readonly Cell[]) =>
    cells.map(({ x, y }, n): Target => ({ kind, n, x, y }));
  const { kind, stands, statues, suns } = board;
  if (kind === 'guess') return all('statue', statues);
  if (kind === 'gate') return all('gate', suns.map(gateCell));
  if (kind === 'shade') return all('stand', stands);
  return [...all('mirror', mirrorCells(board, now)), ...all('stand', stands)];
}
/** Everything stands up: whoever taps the head of an animal means the animal. */
const STANDS = 0.24;
/** The one of these under a finger. */
export function targetAt(
  at: RayLayout,
  targets: readonly Target[],
  x: number,
  y: number,
): Target | null {
  let best: Target | null = null;
  let least = Math.max(30, at.unit * 0.72);
  for (const target of targets) {
    const place = at.place(target);
    const d = Math.hypot(place.x - x, place.y - at.unit * STANDS - y);
    if (d < least) [best, least] = [target, d];
  }
  return best;
}
