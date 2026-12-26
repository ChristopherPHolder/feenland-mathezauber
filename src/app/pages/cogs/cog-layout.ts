import { loose, perches } from './cog-boards';
import {
  type Belt,
  type Board,
  type Cog,
  distance,
  fits,
  type Peg,
  type Put,
  type Size,
} from './cog-gears';

/** How steeply the picture looks down on the table. */
export const PITCH = (56 * Math.PI) / 180;
/** A place that is as deep as it is wide looks this much lower. */
export const FLAT = Math.sin(PITCH);
/** Upstairs is this high over the table, and looks this much further up. */
export const FLOOR = 0.42;
export const liftOf = (cog: Pick<Cog, 'floor'> | null | undefined): number =>
  cog?.floor ? FLOOR * Math.cos(PITCH) : 0;
/** The middle of a belt: there it is taken hold of. */
export const middleOf = ({ a, b }: Belt, cogs: readonly Cog[]): Peg => ({
  x: (cogs[a]!.x + cogs[b]!.x) / 2,
  y: (cogs[a]!.y + cogs[b]!.y) / 2,
});

export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface CogLayout {
  readonly width: number;
  readonly height: number;
  /** How wide a step of size is, in pixels. */
  readonly unit: number;
  /** A place on the table, in pixels. */
  readonly place: (peg: Peg) => Point;
  /** The table is turned by a quarter, clockwise: what goes round to the right still does. */
  readonly turned: boolean;
  /** The table as it lies there. */
  readonly wide: number;
  readonly deep: number;
  readonly top: number;
}
/** Room round the machine: the frame, and behind it the dancers' heads. */
export const EDGE = { side: 0.75, back: 2.1, front: 0.8 } as const;

export function cogLayout(
  w: number,
  h: number,
  board: Pick<Board, 'width' | 'height'>,
  { timed = false }: { readonly timed?: boolean } = {},
): CogLayout {
  const width = w || 640;
  const height = h || 480;
  const top = timed ? 56 : 4;
  const free = height - top - 4;
  const size = (wide: number, deep: number) =>
    Math.min(
      width / (wide + EDGE.side * 2),
      free / (deep * FLAT + EDGE.back + EDGE.front * FLAT),
      64,
    );
  const turned = size(board.height, board.width) > size(board.width, board.height) * 1.02;
  const [wide, deep] = turned ? [board.height, board.width] : [board.width, board.height];
  const unit = size(wide, deep);
  const left = (width - unit * wide) / 2;
  const tall = unit * (deep * FLAT + EDGE.back + EDGE.front * FLAT);
  const first = top + (free - tall) / 2 + unit * EDGE.back;
  return {
    width,
    height,
    unit,
    turned,
    wide,
    deep,
    top,
    place: ({ x, y }) => {
      const [across, down] = turned ? [board.height - y, x] : [x, y];
      return { x: left + unit * across, y: first + unit * FLAT * down };
    },
  };
}

/** Where a dancer's bubble goes: to the right, unless it would hide the pegs there. */
export function bubbleSide(at: CogLayout, { cogs, pegs }: Board, seat: number): 1 | -1 {
  const here = cogs[seat] ?? pegs[seat - cogs.length]!;
  const [next] = pegs
    .filter((peg) => peg !== here)
    .sort((a, b) => distance(a, here) - distance(b, here));
  return next && at.place(next).x > at.place(here).x + at.unit * 0.4 ? -1 : 1;
}

export interface Target extends Peg {
  readonly kind: 'peg' | 'cog' | 'dancer' | 'belt';
  readonly n: number;
  /** How far round it a finger still means it. */
  readonly size: number;
  /** How high it stands: whoever taps a dancer's head means the dancer. */
  readonly tall: number;
}
/** What a child can tap on this table. */
export function targetsOf(
  board: Board,
  { put, hold, wrong, from = 0 }: { readonly put: Put; readonly hold: Size | null; readonly wrong: readonly number[]; readonly from?: number }, // prettier-ignore
): readonly Target[] {
  const { kind, cogs, pegs, dancers } = board;
  const spots: readonly (Peg & { readonly size?: number })[] = [...cogs, ...pegs];
  if (kind === 'pick')
    return dancers.flatMap(
      ({ at }, n) =>
      wrong.includes(n) ? [] : [{ kind: 'dancer', n, x: spots[at]!.x, y: spots[at]!.y, size: 1.3, tall: 0.9 + liftOf(cogs[at]) } as const], // prettier-ignore
    );
  if (kind === 'twist')
    return board.belts.map((belt, n) => ({ kind: 'belt', n, ...middleOf(belt, cogs), size: 1, tall: 0.3 })); // prettier-ignore
  if (kind === 'take' || kind === 'seat')
    return (kind === 'take' ? loose(board) : perches(board).filter((n) => n !== from)).map((n) => ({ kind: 'cog', n, x: cogs[n]!.x, y: cogs[n]!.y, size: cogs[n]!.size, tall: 0.2 })); // prettier-ignore
  if (kind === 'count') return [];
  // Only pegs with room for the cog in the hand can be meant, or cogs that can go again.
  const open = pegs.map((_, n) => put[n] ?? (hold && fits(board, put, n, hold) ? 0 : null));
  const some = open.some((one) => one !== null);
  return pegs.flatMap(
    ({ x, y }, n) =>
    open[n] === null && some ? [] : [{ kind: 'peg', n, x, y, size: open[n] || 0.7, tall: 0.1 } as const], // prettier-ignore
  );
}
/** The one of these under a finger. */
export function targetAt(
  at: CogLayout,
  targets: readonly Target[],
  x: number,
  y: number,
): Target | null {
  let best: Target | null = null;
  let least = 1;
  for (const target of targets) {
    const place = at.place(target);
    const [dx, dy] = [place.x - x, (place.y - at.unit * target.tall - y) / FLAT];
    // Nearest first, and bigger things reach further; nothing is smaller than a finger.
    const far = Math.hypot(dx, dy) / Math.max(30, at.unit * (target.size + 0.25));
    if (far < least) [best, least] = [target, far];
  }
  return best;
}
