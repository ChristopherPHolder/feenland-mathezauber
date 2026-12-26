import {
  type Cell,
  flipped,
  type Freedom,
  hasTwoSides,
  type Pose,
  poseCells,
  turned,
} from './robots-parts';
import type { RobotTask } from './robots-stages';
import {
  fillings,
  freedomOf,
  fullMask,
  maskOf,
  type Option,
  optionsOf,
  type Placed,
} from './robots-solver';

export interface RobotPlay {
  readonly task: RobotTask;
  /** How every part lies in the hand or in the belly right now. */
  readonly poses: readonly Pose[];
  /** Where in the belly it is, or null while it lies on the table. */
  readonly at: readonly (Cell | null)[];
  /** In the order they went in: a hiccup throws out the last one. */
  readonly order: readonly number[];
  /** How often a part was taken out again. */
  readonly takes: number;
}
export const startPlay = (task: RobotTask): RobotPlay => ({
  task,
  poses: task.pieces.map(({ pose }) => pose),
  at: task.pieces.map(() => null),
  order: [],
  takes: 0,
});

export const placedOf = ({ task, poses, at }: RobotPlay, piece: number): Placed | null => {
  const here = at[piece];
  return here ? { ...task.pieces[piece]!, pose: poses[piece]!, at: here } : null;
};
const covered = (play: RobotPlay, without = -1): number =>
  play.at.reduce((mask, here, piece) => {
    const one = here && piece !== without ? placedOf(play, piece) : null;
    return one ? mask | maskOf(play.task.belly, one) : mask;
  }, 0);
export const freeCells = (play: RobotPlay): readonly Cell[] => {
  const mask = covered(play);
  return play.task.belly.cells.filter((_, n) => !(mask & (1 << n)));
};
export const isDone = (play: RobotPlay): boolean => covered(play) === fullMask(play.task.belly);
/** Which part lies on this square. */
export const pieceAt = (play: RobotPlay, [x, y]: Cell): number | null => {
  const n = play.at.findIndex((here, piece) =>
    here
      ? poseCells(play.task.pieces[piece]!.part, play.poses[piece]!).some(
          ([cx, cy]) => cx + here[0] === x && cy + here[1] === y,
        )
      : false,
  );
  return n < 0 ? null : n;
};

export function fits(play: RobotPlay, piece: number, at: Cell): boolean {
  const { part } = play.task.pieces[piece]!;
  const mask = maskOf(play.task.belly, { part, pose: play.poses[piece]!, at });
  return !!mask && !(mask & covered(play, piece));
}
const set = <T>(list: readonly T[], n: number, value: T): readonly T[] =>
  list.map((one, k) => (k === n ? value : one));

export function put(play: RobotPlay, piece: number, at: Cell): RobotPlay {
  if (!fits(play, piece, at)) return play;
  return {
    ...play,
    at: set(play.at, piece, at),
    order: [...play.order.filter((one) => one !== piece), piece],
  };
}
export function takeOut(play: RobotPlay, piece: number): RobotPlay {
  if (!play.at[piece]) return play;
  return {
    ...play,
    at: set(play.at, piece, null),
    order: play.order.filter((one) => one !== piece),
    takes: play.takes + 1,
  };
}
/** Hic! The part that went in last is out again. It was not the child, so it does not count. */
export function hiccup(play: RobotPlay): RobotPlay {
  const last = play.order.at(-1);
  if (last === undefined || isDone(play)) return play;
  return { ...takeOut(play, last), takes: play.takes };
}
/** What may be done with this part: a rusty one stays the way it lies. */
export const freeOf = ({ task }: RobotPlay, piece: number): Freedom =>
  freedomOf(task.pieces[piece]!, task.freedom);
/** Only a part on the table can be turned. */
export function turn(play: RobotPlay, piece: number): RobotPlay {
  if (play.at[piece] || freeOf(play, piece) === 'still') return play;
  return { ...play, poses: set(play.poses, piece, turned(play.poses[piece]!)) };
}
export function flip(play: RobotPlay, piece: number): RobotPlay {
  if (play.at[piece] || freeOf(play, piece) !== 'flip') return play;
  return { ...play, poses: set(play.poses, piece, flipped(play.poses[piece]!)) };
}
export const canFlip = (play: RobotPlay, piece: number): boolean =>
  freeOf(play, piece) === 'flip' && hasTwoSides(play.task.pieces[piece]!.part);
/** The same belly without the pictures: what fits there now was only kept out by one of them. */
export const plain = (play: RobotPlay): RobotPlay => ({
  ...play,
  task: { ...play.task, belly: { ...play.task.belly, sockets: [] } },
});

/**
 * Where a part goes when the child taps a square: so that it covers that square, as close as it can
 * with its middle on the finger. Null when it does not fit there the way it lies.
 */
export function spotFor(play: RobotPlay, piece: number, [x, y]: Cell): Cell | null {
  const cells = poseCells(play.task.pieces[piece]!.part, play.poses[piece]!);
  const middle = [0, 1].map(
    (axis) => cells.reduce((sum, cell) => sum + cell[axis]!, 0) / cells.length,
  );
  const spots = cells
    .map(([cx, cy]) => ({
      at: [x - cx, y - cy] as Cell,
      off: Math.hypot(cx - middle[0]!, cy - middle[1]!),
    }))
    .filter(({ at }) => fits(play, piece, at))
    .sort((a, b) => a.off - b.off);
  return spots[0]?.at ?? null;
}
/** Where a part goes that hangs over the belly with its corner at this place, in squares. */
export function snap(play: RobotPlay, piece: number, x: number, y: number): Cell | null {
  let best: Cell | null = null;
  let least = 0.86;
  for (let cy = Math.floor(y); cy <= Math.floor(y) + 1; cy++)
    for (let cx = Math.floor(x); cx <= Math.floor(x) + 1; cx++) {
      const off = Math.hypot(cx - x, cy - y);
      if (off < least && fits(play, piece, [cx, cy])) [best, least] = [[cx, cy], off];
    }
  return best;
}

// ---- The lamp ------------------------------------------------------------------------------------------

const wayFrom = (play: RobotPlay): readonly Option[] | null => {
  const { belly, pieces, freedom } = play.task;
  const used = play.order.reduce((mask, piece) => mask | (1 << piece), 0);
  const options = optionsOf(belly, pieces, freedom);
  return fillings(options, fullMask(belly), { most: 1 }, covered(play), used)[0] ?? null;
};
export type Advice =
  /** This part is in the way of all the others. */
  | { readonly kind: 'wrong'; readonly piece: number }
  /** So far so good: this square has the fewest choices, begin there. */
  | { readonly kind: 'corner'; readonly cell: Cell }
  /** And this is who goes there. */
  | { readonly kind: 'next'; readonly piece: number; readonly pose: Pose; readonly at: Cell };
/** What the lamp shines on. The first time it says where to look, the second time what goes there. */
export function adviceFor(play: RobotPlay, again: boolean): Advice {
  const way = wayFrom(play);
  if (!way) {
    // One that lets the others in once it is gone, or else the last one.
    const wrong = [...play.order].reverse().find((piece) => wayFrom(takeOut(play, piece)));
    return { kind: 'wrong', piece: wrong ?? play.order.at(-1)! };
  }
  const { belly, pieces, freedom } = play.task;
  const taken = covered(play);
  const open = optionsOf(belly, pieces, freedom).filter(
    ({ piece, mask }) => !play.at[piece] && !(mask & taken),
  );
  const choices = belly.cells.map((cell, n) => ({
    cell,
    n,
    count: taken & (1 << n) ? Infinity : open.filter(({ mask }) => mask & (1 << n)).length,
  }));
  const { cell, n } = choices.reduce((a, b) => (b.count < a.count ? b : a));
  if (!again) return { kind: 'corner', cell };
  const { piece, pose, at } = way.find(({ mask }) => mask & (1 << n))!;
  return { kind: 'next', piece, pose, at };
}

// ---- Stars, points and time ----------------------------------------------------------------------

export const DONE_POINTS = 20;
/** The child found every place itself. */
export const CLEAN_POINTS = 20;
/** Hardly a part had to come out again. */
export const NEAT_POINTS = 10;
export const CLOCK_POINTS = 15;
/** So many parts may come out again. */
export const freeTakes = ({ pieces, spare }: RobotTask): number =>
  Math.floor((pieces.length - spare) / 2);

/** Three stars when every robot was done alone, two when at least half of them were. */
export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const good = clean.filter(Boolean).length;
  if (good === clean.length) return 3;
  return good * 2 >= clean.length ? 2 : 1;
}

export type RobotsPace = 'off' | 'relaxed' | 'normal' | 'fast';
/** Seconds until the hiccup: to look, and for every part. */
export const ROBOTS_PACES = [
  { id: 'off', label: 'paceOff', look: 0, part: 0 },
  { id: 'relaxed', label: 'paceRelaxed', look: 16, part: 15 },
  { id: 'normal', label: 'paceNormal', look: 11, part: 10 },
  { id: 'fast', label: 'paceFast', look: 7, part: 6 },
] as const satisfies readonly { id: RobotsPace; label: string; look: number; part: number }[];
export const parseRobotsPace = (value: unknown): RobotsPace =>
  ROBOTS_PACES.find(({ id }) => id === value)?.id ?? 'off';
/** Turning and flipping multiply what there is to try. */
const EFFORT = { still: 0.8, turn: 1, flip: 1.4 } as const;
export function clockSeconds(pace: RobotsPace, { pieces, freedom }: RobotTask): number {
  const { look, part } = ROBOTS_PACES.find(({ id }) => id === pace)!;
  return Math.round(look + part * pieces.length * EFFORT[freedom] * (1 + pieces.length / 12));
}
