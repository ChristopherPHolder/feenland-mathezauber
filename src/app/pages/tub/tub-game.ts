import { type Board, cubesOf, leanOf, type Piece, type Rider } from './tub-boards';
import { floats } from './tub-stuff';

/** What happened last; the picture shows it once. */
export interface Happening {
  /** Counted, so the same thing twice is two things. */
  readonly n: number;
  readonly what: 'none' | 'fits' | 'lost' | 'in' | 'over' | 'low' | 'sits' | 'tips' | 'leans' | 'back'; // prettier-ignore
  /** Which thing, piece or animal it was about. */
  readonly who: number;
  /** For a raft that tips over: where they all sat. */
  readonly riders: readonly (number | null)[];
}
/** The rules of The Bathtub Harbour, without a page: one round, and how far the child has got. */
export interface TubPlay {
  readonly board: Board;
  /** For a crossing: the things in the gaps, and those that went the other way. */
  readonly landed: readonly number[];
  readonly lost: readonly { readonly thing: number; readonly gap: number }[];
  /** For the glass: the pieces in it, in the order they went in. */
  readonly inside: readonly number[];
  /** For the raft: where every animal of the crew sits. */
  readonly seats: readonly (number | null)[];
  /** The animal that goes on board with the next tap. */
  readonly hold: number | null;
  readonly misses: number;
  readonly last: Happening;
  /** Somebody asked for help: something more can be seen. */
  readonly shown: boolean;
  readonly solved: boolean;
}
export function startPlay(board: Board): TubPlay {
  return {
    board,
    landed: [],
    lost: [],
    inside: [],
    seats: board.kind === 'raft' ? board.crew.map(() => null) : [],
    hold: board.kind === 'raft' ? 0 : null,
    misses: 0,
    last: { n: 0, what: 'none', who: 0, riders: [] },
    shown: false,
    solved: false,
  };
}
const happens = (play: TubPlay, what: Happening['what'], who: number, riders: Happening['riders'] = []): Happening => ({ n: play.last.n + 1, what, who, riders }); // prettier-ignore

// ---- The crossing, and the crab ----------------------------------------------------------------------------

/** Drops a thing from the shelf into the water, over the next gap. */
function dropThing(play: TubPlay, thing: number): TubPlay {
  const { board, landed, lost } = play;
  if (board.kind !== 'hop' || !board.things[thing]) return play;
  if (landed.includes(thing) || lost.some((one) => one.thing === thing)) return play;
  if (floats(board.things[thing]) === (board.wants === 'float')) {
    const now = [...landed, thing];
    return { ...play, landed: now, last: happens(play, 'fits', thing), solved: now.length === board.gaps }; // prettier-ignore
  }
  return {
    ...play,
    lost: [...lost, { thing, gap: landed.length }],
    misses: play.misses + 1,
    last: happens(play, 'lost', thing),
  };
}

// ---- The glass -----------------------------------------------------------------------------------------------

/** So many cubes are under water. */
export const levelOf = ({ board, inside }: Pick<TubPlay, 'board' | 'inside'>): number =>
  board.kind === 'rise' ? cubesOf([...board.start, ...inside.map((n) => board.pieces[n]!)]) : 0;
export const isFull = ({ board, inside }: TubPlay): boolean =>
  board.kind === 'rise' && inside.length >= board.take;
function dropPiece(play: TubPlay, piece: number): TubPlay {
  const { board, inside } = play;
  if (board.kind !== 'rise' || !board.pieces[piece] || inside.includes(piece) || isFull(play)) return play; // prettier-ignore
  const now = [...inside, piece];
  const level = levelOf({ board, inside: now });
  // Too much: the ledge gets wet, and the piece comes back.
  if (level > board.goal) return { ...play, misses: play.misses + 1, last: happens(play, 'over', piece) }; // prettier-ignore
  const solved = level === board.goal;
  const low = !solved && now.length === board.take;
  return { ...play, inside: now, solved, misses: play.misses + (low ? 1 : 0), last: happens(play, low ? 'low' : 'in', piece) }; // prettier-ignore
}
export function takeOut(play: TubPlay, piece: number): TubPlay {
  if (play.solved || !play.inside.includes(piece)) return play;
  return { ...play, inside: play.inside.filter((one) => one !== piece), last: happens(play, 'back', piece) }; // prettier-ignore
}
/** Drops a thing or a piece into the water. */
export const drop = (play: TubPlay, n: number): TubPlay =>
  play.solved ? play : play.board.kind === 'hop' ? dropThing(play, n) : dropPiece(play, n);

// ---- The raft --------------------------------------------------------------------------------------------------

export function ridersOf(board: Board, seats: TubPlay['seats']): readonly Rider[] {
  if (board.kind !== 'raft') return [];
  return [...board.aboard, ...seats.flatMap((seat, n) => (seat === null ? [] : [{ who: board.crew[n]!, seat }]))]; // prettier-ignore
}
export const leans = ({ board, seats }: Pick<TubPlay, 'board' | 'seats'>): number =>
  leanOf(ridersOf(board, seats));
const waits = (seats: TubPlay['seats']): number | null => {
  const next = seats.indexOf(null);
  return next < 0 ? null : next;
};
/** Takes an animal by the paw; if it sits on the raft already, it comes back first. */
export function choose(play: TubPlay, crew: number): TubPlay {
  const { solved, seats } = play;
  if (solved || seats[crew] === undefined) return play;
  if (seats[crew] === null) return { ...play, hold: crew };
  return { ...play, seats: seats.map((seat, n) => (n === crew ? null : seat)), hold: crew, last: happens(play, 'back', crew) }; // prettier-ignore
}
export const isFree = ({ board, seats }: TubPlay, seat: number): boolean =>
  !ridersOf(board, seats).some((rider) => rider.seat === seat);
export function sit(play: TubPlay, seat: number): TubPlay {
  const { board, seats, hold, solved } = play;
  if (solved || board.kind !== 'raft' || hold === null || !isFree(play, seat)) return play;
  const now = seats.map((one, n) => (n === hold ? seat : one));
  const lean = leanOf(ridersOf(board, now));
  // Too much on one side: everybody slides into the water and has to climb out again.
  if (Math.abs(lean) > board.limit)
    return { ...play, seats: seats.map(() => null), hold: 0, misses: play.misses + 1, last: happens(play, 'tips', hold, now) }; // prettier-ignore
  const all = !now.includes(null);
  return {
    ...play,
    seats: now,
    hold: waits(now),
    solved: all && lean === 0,
    misses: play.misses + (all && lean !== 0 ? 1 : 0),
    last: happens(play, all && lean !== 0 ? 'leans' : 'sits', hold),
  };
}

export const helpFor = (play: TubPlay): TubPlay => (play.solved ? play : { ...play, shown: true });

// ---- Points, stars and the clock -------------------------------------------------------------------------

export const ROUND_POINTS = 20;
export const CLEAN_POINTS = 10;
export const CLOCK_POINTS = 15;
/** Right at once, and without help. */
export const isClean = (play: TubPlay, helped: boolean): boolean => !play.misses && !helped;
export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const share = clean.filter(Boolean).length / clean.length;
  return share >= 0.75 ? 3 : share >= 0.5 ? 2 : 1;
}

export type TubPace = 'off' | 'relaxed' | 'normal' | 'fast';
/** How much of the usual time there is until the shark comes. */
export const TUB_PACES = [
  { id: 'off', label: 'paceOff', share: 0 },
  { id: 'relaxed', label: 'paceRelaxed', share: 1.7 },
  { id: 'normal', label: 'paceNormal', share: 1 },
  { id: 'fast', label: 'paceFast', share: 0.6 },
] as const satisfies readonly { id: TubPace; label: string; share: number }[];
export const parseTubPace = (value: unknown): TubPace =>
  TUB_PACES.find(({ id }) => id === value)?.id ?? 'off';

/** The seconds a round needs at the normal pace: a look round, and then one after the other. */
function usual(board: Board): number {
  if (board.kind === 'hop') return 8 + board.things.length * 2 + board.gaps * 2;
  if (board.kind === 'rise') return 12 + board.pieces.length * 2 + board.take * 5;
  return 14 + board.aboard.length * 4 + board.crew.length * 7;
}
export const roundSeconds = (pace: TubPace, board: Board): number =>
  Math.round((TUB_PACES.find(({ id }) => id === pace)!.share * usual(board)) / 5) * 5;
export type { Piece };
