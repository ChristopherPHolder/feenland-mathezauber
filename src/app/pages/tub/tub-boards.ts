import { pick, shuffle } from '../../core/random';
import { CREW, CUBE_KILOS, type CrewId, type CubeMade, floats, HOLLOWS, saltedOnly, STUFF, STUFF_IDS, type StuffId, TWINS, weightOf } from './tub-stuff'; // prettier-ignore

/** Fill the gaps with things that stay up, or bring the crab what comes down. */
export interface HopBoard {
  readonly kind: 'hop';
  readonly wants: 'float' | 'sink';
  readonly gaps: number;
  readonly things: readonly StuffId[];
  /** The bath is full of very salty water. */
  readonly salt?: boolean;
}
/** Some cubes in one piece; every cube is as big as every other. A wooden one floats. */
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
  /** Only so many of the crew come along: whoever fits. */
  readonly take?: number;
  /** Places with a puddle on them: nobody sits there. */
  readonly wet?: readonly number[];
  /** Everybody of the crew sits on board already, here, and one of them has to move. */
  readonly from?: readonly number[];
}
export type CargoLook = 'crate' | 'barrel' | 'chest';
export interface Cargo {
  readonly kilos: number;
  readonly look: CargoLook;
}
/** Load the boat until its red line is at the water: here the kilos count, and not the size. */
export interface LoadBoard {
  readonly kind: 'load';
  /** So many kilos bring it down to the red line. */
  readonly goal: number;
  /** Is on board already. */
  readonly start: readonly Cargo[];
  readonly cargo: readonly Cargo[];
  readonly take: number;
}
export type Board = HopBoard | RiseBoard | RaftBoard | LoadBoard;

// ---- What a level asks for ------------------------------------------------------------------------------

export type Theme = 'plain' | 'twins' | 'size' | 'hollow' | 'salt' | 'all';
export type Plan =
  | { readonly kind: 'hop'; readonly wants: HopBoard['wants']; readonly gaps: number; readonly things: number; readonly theme: Theme } // prettier-ignore
  | { readonly kind: 'rise'; readonly take: number; readonly pieces: number; readonly start?: number; readonly kilos?: boolean; readonly wood?: boolean; readonly most?: number } // prettier-ignore
  | { readonly kind: 'raft'; readonly seats: 2 | 3; readonly aboard: number; readonly crew: number; readonly same?: boolean } // prettier-ignore
  /** So many places are dry, and just as many animals may come. */
  | { readonly kind: 'pick'; readonly aboard: number; readonly take: 1 | 2 }
  | { readonly kind: 'move'; readonly crew: number }
  | { readonly kind: 'load'; readonly take: number; readonly cargo: number; readonly start?: boolean; readonly most: number }; // prettier-ignore

/** So far one side may be heavier. */
export const LIMIT = 4;

/** Things nobody has to think about for long. */
const PLAIN: readonly StuffId[] = ['cork', 'woodspoon', 'plank', 'log', 'woodball', 'rock', 'pebble', 'key', 'metalspoon', 'ironball', 'brick']; // prettier-ignore
/** The big one floats, and the small one sinks. */
const isHollow = (id: StuffId) => STUFF[id].made === 'hollow';
/** An egg tells how old it is: in plain water an old one floats. So it is only in the salty bath. */
const FRESH = STUFF_IDS.filter((id) => STUFF[id].made !== 'egg');
/** Full things; the hollow ones have a level of their own. */
const FULL = FRESH.filter((id) => !isHollow(id));
const SURPRISE = FULL.filter((id) => (floats(id) ? STUFF[id].size > 1 : STUFF[id].size < 3));

function hopBoard(
  { wants, gaps, things, theme }: Extract<Plan, { kind: 'hop' }>,
  random: () => number,
): HopBoard {
  // prettier-ignore
  const right = (id: StuffId) => floats(id) === (wants === 'float');
  const others = things - gaps;
  let chosen: readonly StuffId[];
  if (theme === 'salt') {
    // What only salt water carries is there every time, and so is what no water carries.
    const all = shuffle(
      random,
      STUFF_IDS.filter((id) => !isHollow(id)),
    );
    const carried = all.filter(saltedOnly);
    const [up, down] = [all.filter((id) => floats(id)), all.filter((id) => !floats(id, true))];
    const many = wants === 'float' ? gaps : others;
    const salted = carried.slice(0, Math.max(1, Math.min(carried.length, many - (random() < 0.5 ? 1 : 0)))); // prettier-ignore
    chosen = [...salted, ...up.slice(0, many - salted.length), ...down.slice(0, things - many)];
    return { kind: 'hop', wants, gaps, things: shuffle(random, chosen), salt: true };
  }
  if (theme === 'twins' || theme === 'hollow') {
    // Both of every pair, and one more of a kind that is needed.
    const kinds = theme === 'twins' ? TWINS : HOLLOWS;
    const pairs = shuffle(random, kinds).slice(0, Math.min(others, kinds.length));
    const both = pairs.flat();
    const more = shuffle(random, FULL).filter((id) => !both.includes(id) && right(id));
    chosen = [...both, ...more.slice(0, things - both.length)];
  } else {
    const from = shuffle(random, theme === 'plain' ? PLAIN : theme === 'size' ? SURPRISE : FRESH); // prettier-ignore
    chosen = [...from.filter(right).slice(0, gaps), ...from.filter((id) => !right(id)).slice(0, others)]; // prettier-ignore
  }
  return { kind: 'hop', wants, gaps, things: shuffle(random, chosen) };
}

/** So many cubes of a piece are under water: wood floats, and half of it looks out. */
export const underOf = ({ cubes, made }: Piece): number => (made === 'wood' ? cubes / 2 : cubes);
export const cubesOf = (pieces: readonly Piece[]): number =>
  pieces.reduce((sum, piece) => sum + underOf(piece), 0);
/** Every choice of at most `take` pieces that brings the water to the line. */
export function risesOf({
  goal,
  start,
  pieces,
  take,
}: Pick<RiseBoard, 'goal' | 'start' | 'pieces' | 'take'>): readonly (readonly number[])[] {
  // prettier-ignore
  return sumsTo(goal - cubesOf(start), pieces.map(underOf), take);
}
/** Every choice of at most `take` of these numbers that makes the sum. */
function sumsTo(
  goal: number,
  all: readonly number[],
  take: number,
): readonly (readonly number[])[] {
  const ways: number[][] = [];
  const go = (from: number, chosen: number[], sum: number) => {
    if (sum === goal) ways.push(chosen);
    if (sum >= goal || chosen.length === take) return;
    for (let n = from; n < all.length; n++) go(n + 1, [...chosen, n], sum + all[n]!);
  };
  go(0, [], 0);
  return ways;
}
export const kilosOf = ({ cubes, made }: Piece): number => cubes * CUBE_KILOS[made];

function riseBoard(
  {
    take,
    pieces: many,
    start: before = 0,
    kilos = false,
    wood = false,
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
    const pieces: Piece[] = sizes.map((cubes) => ({ cubes, made: made(cubes) }));
    if (wood) {
      // One piece of wood, and always one of the same size that goes down.
      const cubes = pick(random, [2, 4] as const);
      const twin = sizes.indexOf(cubes);
      if (twin < 0) continue;
      pieces[(twin + 1) % many] = { cubes, made: 'wood' };
      if (new Set(pieces.map(underOf)).size < many - 1) continue;
    }
    const start: Piece[] = before ? [{ cubes: before as Piece['cubes'], made: 'stone' }] : [];
    const chosen = shuffle(random, pieces).slice(0, take);
    const goal = cubesOf(chosen) + before;
    if (goal > most || goal - before < 2) continue;
    const board = { kind: 'rise', goal, start, pieces, take, kilos } as const;
    const ways = risesOf(board);
    // It takes all that may go in, and it is not simply everything there is.
    if (ways.some((way) => way.length !== take) || ways.length > 2) continue;
    if (wood) {
      // The wood is needed, or it would do if wood pushed as much as stone: it has to be thought of.
      const isWood = (way: readonly number[]) => way.some((n) => pieces[n]!.made === 'wood');
      const full = sumsTo(goal - before, pieces.map(({ cubes }) => cubes), take); // prettier-ignore
      if (!ways.some(isWood) && !full.some(isWood)) continue;
    }
    return board;
  }
}

// ---- The boat ----------------------------------------------------------------------------------------------

const LOOKS: readonly CargoLook[] = ['crate', 'barrel', 'chest'];
export const kilosIn = (cargo: readonly Cargo[]): number =>
  cargo.reduce((sum, { kilos }) => sum + kilos, 0);
export const loadsOf = ({
  goal,
  start,
  cargo,
  take,
}: LoadBoard): readonly (readonly number[])[] => {
  // prettier-ignore
  return sumsTo(goal - kilosIn(start), cargo.map(({ kilos }) => kilos), take);
};
function loadBoard(
  { take, cargo: many, start: before = false, most }: Extract<Plan, { kind: 'load' }>,
  random: () => number,
): LoadBoard {
  // prettier-ignore
  const one = (kilos: number): Cargo => ({ kilos, look: pick(random, LOOKS) });
  const numbers = Array.from({ length: Math.min(7, most - 1) }, (_, n) => n + 1);
  for (;;) {
    const cargo = shuffle(random, numbers).slice(0, many).map(one);
    const start = before ? [one(pick(random, [1, 2, 3]))] : [];
    const goal = kilosIn([...start, ...shuffle(random, cargo).slice(0, take)]);
    if (goal > most || goal < Math.max(4, most - 4)) continue;
    // The biggest one is never the heaviest: looking is not enough.
    const heavy = cargo.reduce((most, next) => (next.kilos > most.kilos ? next : most));
    if (heavy.look === 'crate' || new Set(cargo.map(({ look }) => look)).size < 2) continue;
    const board = { kind: 'load', goal, start, cargo, take } as const;
    const ways = loadsOf(board);
    if (ways.every((way) => way.length === take) && ways.length <= 2) return board;
  }
}

// ---- The raft ----------------------------------------------------------------------------------------------

/** How much heavier the right side is: whoever sits further out counts more. */
export const leanOf = (riders: readonly Rider[]): number =>
  riders.reduce((sum, { who, seat }) => sum + weightOf(who) * seat, 0);
export const seatsOf = ({ seats }: Pick<RaftBoard, 'seats'>): readonly number[] =>
  Array.from({ length: seats * 2 }, (_, n) => (n < seats ? n - seats : n - seats + 1));
/** The places somebody may sit on. */
export const drySeats = (board: Pick<RaftBoard, 'seats' | 'wet'>): readonly number[] =>
  seatsOf(board).filter((seat) => !board.wet?.includes(seat));
/** So many of the crew sit on board in the end. */
export const comingAlong = ({ take, crew }: RaftBoard): number => take ?? crew.length;

export interface Step {
  readonly crew: number;
  readonly seat: number;
}
/** Every order in which everybody can go on board without tipping, up to so many. */
export function raftWays(board: RaftBoard, most = 200): readonly (readonly Step[])[] {
  const ways: Step[][] = [];
  const go = (steps: Step[], riders: readonly Rider[]) => {
    if (ways.length >= most) return;
    if (steps.length === comingAlong(board)) {
      if (leanOf(riders) === 0) ways.push(steps);
      return;
    }
    board.crew.forEach((who, crew) => {
      if (steps.some((step) => step.crew === crew)) return;
      for (const seat of drySeats(board)) {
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

/** Who fits? Places are given, and all four animals are waiting. */
function pickBoard(
  { aboard: before, take }: Extract<Plan, { kind: 'pick' }>,
  random: () => number,
): RaftBoard {
  // prettier-ignore
  for (;;) {
    const seats = shuffle(random, seatsOf({ seats: 3 }));
    const aboard = seats.slice(0, before).map((seat) => ({ who: pick(random, CREW), seat }));
    const wet = seats.slice(before + take).sort((a, b) => a - b);
    const board = { kind: 'raft', seats: 3, aboard, crew: shuffle(random, CREW), limit: LIMIT, take, wet } as const; // prettier-ignore
    const lean = leanOf(aboard);
    if (!lean || Math.abs(lean) > LIMIT) continue;
    if (new Set(aboard.map(({ who }) => who)).size < Math.min(2, before)) continue;
    // The same animals in another order are the same answer.
    const ways = new Set(raftWays(board).map((way) => way.map(({ crew, seat }) => `${crew} ${seat}`).sort().join())); // prettier-ignore
    if (ways.size === 1) return board;
  }
}

/** Every single move that makes the raft level. */
export function movesOf({ crew, from, seats }: RaftBoard): readonly Step[] {
  if (!from) return [];
  const riders = crew.map((who, n) => ({ who, seat: from[n]! }));
  return crew.flatMap((_, n) =>
    seatsOf({ seats })
      .filter((seat) => !from.includes(seat))
      .filter((seat) => leanOf(riders.map((one, k) => (k === n ? { ...one, seat } : one))) === 0)
      .map((seat) => ({ crew: n, seat })),
  );
}
/** One has to move: everybody sits on board, and it is crooked. */
function moveBoard({ crew: many }: Extract<Plan, { kind: 'move' }>, random: () => number) {
  for (;;) {
    const crew = Array.from({ length: many }, () => pick(random, CREW));
    if (crew.some((who) => crew.filter((one) => one === who).length > 2)) continue;
    const from = shuffle(random, seatsOf({ seats: 3 })).slice(0, many);
    const board = { kind: 'raft', seats: 3, aboard: [], crew, limit: LIMIT, from } as const;
    const lean = leanOf(crew.map((who, n) => ({ who, seat: from[n]! })));
    if (!lean || Math.abs(lean) > LIMIT) continue;
    const { length } = movesOf(board);
    if (length && length <= 2) return board satisfies RaftBoard;
  }
}

export function buildBoard(plan: Plan, random: () => number): Board {
  switch (plan.kind) {
    case 'hop':
      return hopBoard(plan, random);
    case 'rise':
      return riseBoard(plan, random);
    case 'raft':
      return raftBoard(plan, random);
    case 'pick':
      return pickBoard(plan, random);
    case 'move':
      return moveBoard(plan, random);
    case 'load':
      return loadBoard(plan, random);
  }
}
