import { pick, shuffle } from '../../core/random';
import { CREW, CUBE_KILOS, type CrewId, type CubeMade, floats, STUFF, STUFF_IDS, type StuffId, TWINS, weightOf } from './tub-stuff'; // prettier-ignore

/** Fill the gaps with things that stay up, or bring the crab what comes down. */
export interface HopBoard {
  readonly kind: 'hop';
  readonly wants: 'float' | 'sink';
  readonly gaps: number;
  readonly things: readonly StuffId[];
}
/** Some cubes in one piece; every cube is as big as every other. */
export interface Piece {
  readonly cubes: 1 | 2 | 3 | 4;
  readonly made: CubeMade;
}
/** Raise the water to the line, with so many pieces. */
export interface RiseBoard {
  readonly kind: 'rise';
  /** So many cubes have to be under water. */
  readonly goal: number;
  /** Lies in the glass already and stays there. */
  readonly start: readonly Piece[];
  readonly pieces: readonly Piece[];
  /** At most so many go in. */
  readonly take: number;
  /** The kilos are written on them. They do not matter. */
  readonly kilos: boolean;
}
export interface Rider {
  readonly who: CrewId;
  /** The place, counted from the mast: left is less than nothing. */
  readonly seat: number;
}
/** Everybody on board, one after the other, and the raft is level at the end. */
export interface RaftBoard {
  readonly kind: 'raft';
  /** So many places on each side of the mast. */
  readonly seats: 2 | 3;
  /** Sits there already and stays. */
  readonly aboard: readonly Rider[];
  readonly crew: readonly CrewId[];
  /** If one side is heavier by more than this, the raft tips over. */
  readonly limit: number;
}
export type Board = HopBoard | RiseBoard | RaftBoard;

// ---- What a level asks for ------------------------------------------------------------------------------

export type Theme = 'plain' | 'twins' | 'size' | 'all';
export type Plan =
  | { readonly kind: 'hop'; readonly wants: HopBoard['wants']; readonly gaps: number; readonly things: number; readonly theme: Theme } // prettier-ignore
  | { readonly kind: 'rise'; readonly take: number; readonly pieces: number; readonly start?: number; readonly kilos?: boolean; readonly most?: number } // prettier-ignore
  | { readonly kind: 'raft'; readonly seats: 2 | 3; readonly aboard: number; readonly crew: number; readonly same?: boolean }; // prettier-ignore

/** So far one side may be heavier. */
export const LIMIT = 4;

/** Things nobody has to think about for long. */
const PLAIN: readonly StuffId[] = ['cork', 'woodspoon', 'plank', 'log', 'woodball', 'rock', 'pebble', 'key', 'metalspoon', 'ironball', 'brick']; // prettier-ignore
/** The big one floats, and the small one sinks. */
const SURPRISE = STUFF_IDS.filter((id) => (floats(id) ? STUFF[id].size > 1 : STUFF[id].size < 3));

function hopBoard(
  { wants, gaps, things, theme }: Extract<Plan, { kind: 'hop' }>,
  random: () => number,
): HopBoard {
  // prettier-ignore
  const right = (id: StuffId) => floats(id) === (wants === 'float');
  const others = things - gaps;
  let chosen: readonly StuffId[];
  if (theme === 'twins') {
    // Both of every pair, and one more of a kind that is needed.
    const pairs = shuffle(random, TWINS).slice(0, Math.min(others, TWINS.length));
    const both = pairs.flat();
    const more = shuffle(random, STUFF_IDS).filter((id) => !both.includes(id) && right(id));
    chosen = [...both, ...more.slice(0, things - both.length)];
  } else {
    const from = shuffle(random, theme === 'plain' ? PLAIN : theme === 'size' ? SURPRISE : STUFF_IDS); // prettier-ignore
    chosen = [...from.filter(right).slice(0, gaps), ...from.filter((id) => !right(id)).slice(0, others)]; // prettier-ignore
  }
  return { kind: 'hop', wants, gaps, things: shuffle(random, chosen) };
}

export const cubesOf = (pieces: readonly Piece[]): number =>
  pieces.reduce((sum, { cubes }) => sum + cubes, 0);
/** Every choice of at most `take` pieces that brings the water to the line. */
export function risesOf({
  goal,
  start,
  pieces,
  take,
}: Pick<RiseBoard, 'goal' | 'start' | 'pieces' | 'take'>): readonly (readonly number[])[] {
  // prettier-ignore
  const ways: number[][] = [];
  const go = (from: number, chosen: number[], sum: number) => {
    if (sum === goal) ways.push(chosen);
    if (sum >= goal || chosen.length === take) return;
    for (let n = from; n < pieces.length; n++) go(n + 1, [...chosen, n], sum + pieces[n]!.cubes);
  };
  go(0, [], cubesOf(start));
  return ways;
}
export const kilosOf = ({ cubes, made }: Piece): number => cubes * CUBE_KILOS[made];

function riseBoard(
  {
    take,
    pieces: many,
    start: before = 0,
    kilos = false,
    most = 8,
  }: Extract<Plan, { kind: 'rise' }>,
  random: () => number,
): RiseBoard {
  // prettier-ignore
  const size = () => pick(random, [1, 2, 3, 4] as const);
  const made = (cubes: number): CubeMade =>
    kilos ? (cubes < 3 ? pick(random, ['iron', 'gold'] as const) : 'stone') : pick(random, ['stone', 'iron', 'gold'] as const); // prettier-ignore
  for (;;) {
    const sizes = Array.from({ length: many }, size);
    // Pieces of the same size would be the same answer twice.
    if (new Set(sizes).size < Math.min(4, many) - (many > 3 ? 1 : 0)) continue;
    const pieces = sizes.map((cubes) => ({ cubes, made: made(cubes) }));
    const start: Piece[] = before ? [{ cubes: before as Piece['cubes'], made: 'stone' }] : [];
    const chosen = shuffle(random, pieces).slice(0, take);
    const goal = cubesOf(chosen) + before;
    if (goal > most || goal - before < 2) continue;
    const board = { kind: 'rise', goal, start, pieces, take, kilos } as const;
    const ways = risesOf(board);
    // It takes all that may go in, and it is not simply everything there is.
    if (ways.every((way) => way.length === take) && ways.length <= 2) return board;
  }
}

/** How much heavier the right side is: whoever sits further out counts more. */
export const leanOf = (riders: readonly Rider[]): number =>
  riders.reduce((sum, { who, seat }) => sum + weightOf(who) * seat, 0);
export const seatsOf = ({ seats }: Pick<RaftBoard, 'seats'>): readonly number[] =>
  Array.from({ length: seats * 2 }, (_, n) => (n < seats ? n - seats : n - seats + 1));

export interface Step {
  readonly crew: number;
  readonly seat: number;
}
/** Every order in which everybody can go on board without tipping, up to so many. */
export function raftWays(board: RaftBoard, most = 200): readonly (readonly Step[])[] {
  const ways: Step[][] = [];
  const go = (steps: Step[], riders: readonly Rider[]) => {
    if (ways.length >= most) return;
    if (steps.length === board.crew.length) {
      if (leanOf(riders) === 0) ways.push(steps);
      return;
    }
    board.crew.forEach((who, crew) => {
      if (steps.some((step) => step.crew === crew)) return;
      for (const seat of seatsOf(board)) {
        if (riders.some((rider) => rider.seat === seat)) continue;
        const now = [...riders, { who, seat }];
        if (Math.abs(leanOf(now)) <= board.limit) go([...steps, { crew, seat }], now);
      }
    });
  };
  go([], board.aboard);
  return ways;
}

function raftBoard(
  { seats, aboard: before, crew: many, same = false }: Extract<Plan, { kind: 'raft' }>,
  random: () => number,
): RaftBoard {
  // prettier-ignore
  for (;;) {
    const crew = Array.from({ length: many }, () => pick(random, CREW));
    const free = shuffle(random, seatsOf({ seats }));
    const aboard = free.slice(0, before).map((seat) => ({ who: pick(random, CREW), seat }));
    const board = { kind: 'raft', seats, aboard, crew, limit: LIMIT } as const;
    if (Math.abs(leanOf(aboard)) > LIMIT || (before > 0 && leanOf(aboard) === 0)) continue;
    // Never more than two of a kind, and in the first rounds the very same animal once more.
    const all = [...crew, ...aboard.map(({ who }) => who)];
    if (all.some((who) => all.filter((one) => one === who).length > 2)) continue;
    if (before === 1 && many === 1 && same !== (crew[0] === aboard[0]!.who)) continue;
    if (many > 1 && new Set(crew).size < Math.min(2, many)) continue;
    if (raftWays(board, 1).length) return board;
  }
}

export function buildBoard(plan: Plan, random: () => number): Board {
  return plan.kind === 'hop' ? hopBoard(plan, random) : plan.kind === 'rise' ? riseBoard(plan, random) : raftBoard(plan, random); // prettier-ignore
}
