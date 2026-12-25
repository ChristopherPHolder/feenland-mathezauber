import { type Random, randomInt } from '../../core/random';
import {
  blockersOf,
  crawlerOf,
  flipped,
  isDone,
  type Leaf,
  leaverOf,
  moved,
  readLeaf,
  roomOf,
  solve,
  without,
} from './jam-leaf';
import type { JamStage } from './jam-stages';

/** One leaf of a round: how it looks at first, and how well it can be done. */
export interface Task {
  readonly leaf: Leaf;
  /** The fewest moves it takes. */
  readonly best: number;
  /** So many moves still count as thought through. */
  readonly goal: number;
}
/** With room for a try or two: nobody has to find the very shortest way. */
export const goalFor = (best: number): number => Math.ceil(best * 1.5) + (best > 1 ? 1 : 0);

/** The leaves of a round, each a different one, easy ones first. */
export function openRound(
  { moves, duo, jams }: JamStage,
  random: Random = Math.random,
): readonly Task[] {
  const taken = new Set<string>();
  return moves.map((best) => {
    const pool = jams[best]!.filter((one) => !taken.has(one));
    const plan = pool[randomInt(random, 0, pool.length - 1)]!;
    taken.add(plan);
    const leaf = readLeaf(plan);
    // Upside down it looks like another leaf. Who leaves upwards has to keep the top.
    const turns = !duo && randomInt(random, 0, 1) === 1;
    return { leaf: turns ? flipped(leaf) : leaf, best, goal: goalFor(best) };
  });
}

// ---- Playing one leaf --------------------------------------------------------------------------------

/** One move that can be taken back: the leaf before it, and who crawled. */
interface Step {
  readonly before: Play;
  readonly id: string;
}
/** A leaf in play. */
export interface Play {
  readonly leaf: Leaf;
  /** Who has crawled off, in this order. */
  readonly out: readonly string[];
  readonly steps: readonly Step[];
}
export const startOf = (leaf: Leaf): Play => leave({ leaf, out: [], steps: [] });

/** Whoever has a free way now crawls off. */
function leave(play: Play): Play {
  const leaver = leaverOf(play.leaf);
  return leaver
    ? leave({ ...play, leaf: without(play.leaf, leaver.id), out: [...play.out, leaver.id] })
    : play;
}
export const isFree = ({ leaf }: Play): boolean => isDone(leaf);
export const movesOf = ({ steps }: Play): number => steps.length;

/**
 * A caterpillar crawls to another place in its lane. Crawling on with the same one is still the
 * same move, and back to where that move began is none at all. Null when it cannot get there.
 * The moves are counted as "solve" counts them, so nobody can do it in fewer than the fewest.
 */
export function crawl(play: Play, id: string, to: number): Play | null {
  const one = crawlerOf(play.leaf, id);
  if (!one || one.at === to) return null;
  const [from, end] = roomOf(play.leaf, one);
  if (to < from || to > end) return null;
  const next = leave({ ...play, leaf: moved(play.leaf, id, to) });
  const last = play.steps.at(-1);
  // Once somebody has left, whoever made room for them begins a new move.
  if (last?.id !== id || play.out.length > last.before.out.length)
    return { ...next, steps: [...play.steps, { before: play, id }] };
  const { before } = last;
  const back = crawlerOf(before.leaf, id)?.at === to && next.out.length === before.out.length;
  return back ? before : { ...next, steps: play.steps };
}
export const undone = (play: Play): Play => play.steps.at(-1)?.before ?? play;

/** One cell that way, or the other way where that is blocked; null when it cannot move at all. */
export function nudge(play: Play, id: string, way: 1 | -1): number | null {
  const one = crawlerOf(play.leaf, id);
  if (!one) return null;
  const [from, to] = roomOf(play.leaf, one);
  for (const step of [way, -way]) {
    const at = one.at + step;
    if (at >= from && at <= to) return at;
  }
  return null;
}

// ---- Help --------------------------------------------------------------------------------------------

/**
 * First the lamp shows who lies in the way; asked again, who moves first on the shortest way from
 * here. Where to is still the child's to find out.
 */
export function lampOn(leaf: Leaf, strong: boolean): readonly string[] {
  if (!strong) return blockersOf(leaf);
  const first = solve(leaf)?.[0];
  return first ? [first.id] : blockersOf(leaf);
}

// ---- Stars, points and time ----------------------------------------------------------------------

export const FREE_POINTS = 30;
export const CLEAN_POINTS = 20;
/** Nobody can do it in fewer moves. */
export const BEST_POINTS = 10;
export const SNAIL_POINTS = 15;

/** Three stars for every leaf done within its goal; of four, one may go wrong. */
export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const good = clean.filter(Boolean).length;
  const missed = clean.length - good;
  if (missed === 0 || (missed === 1 && clean.length > 3)) return 3;
  return good * 2 >= clean.length ? 2 : 1;
}

export type JamPace = 'off' | 'relaxed' | 'normal' | 'fast';
/** Seconds for a leaf: something to look around, and so much for every move it takes. */
export const JAM_PACES = [
  { id: 'off', label: 'paceOff', look: 0, move: 0 },
  { id: 'relaxed', label: 'paceRelaxed', look: 20, move: 14 },
  { id: 'normal', label: 'paceNormal', look: 14, move: 9 },
  { id: 'fast', label: 'paceFast', look: 9, move: 6 },
] as const satisfies readonly { id: JamPace; label: string; look: number; move: number }[];
export const parseJamPace = (value: unknown): JamPace =>
  JAM_PACES.find(({ id }) => id === value)?.id ?? 'off';
export function snailSeconds(pace: JamPace, best: number): number {
  const { look, move } = JAM_PACES.find(({ id }) => id === pace)!;
  return look + move * best;
}
