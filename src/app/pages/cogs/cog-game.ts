import { loose, perches, works } from './cog-boards';
import {
  answerOf,
  type Belt,
  type Board,
  fits,
  leftOf,
  type Put,
  roundsOf,
  type Run,
  run,
  type Size,
  SIZES,
  spotsOf,
  type Trouble,
  troubleOf,
} from './cog-gears';

/** The rules of The Music Box, without a page: one machine, and how far the child has got. */
export interface CogPlay {
  readonly board: Board;
  /** What is on every peg. */
  readonly put: Put;
  /** The cog that has been taken out. */
  readonly out: number | null;
  /** The cog the hamster runs on. */
  readonly from: number;
  /** The belts as they lie now. */
  readonly belts: readonly Belt[];
  /** The cog in the hand: the next tap on a peg puts it there. */
  readonly hold: Size | null;
  /** The hamster runs. After a try that went wrong it goes on running, so every change shows. */
  readonly runs: boolean;
  /** So often it ran and somebody did not dance. */
  readonly misses: number;
  /** What was tapped and is not it: dancers, or numbers of rounds. */
  readonly wrong: readonly number[];
  /** So many cogs tell which way they turn, for whoever asked. */
  readonly shown: number;
  readonly solved: boolean;
}
export function startPlay(board: Board): CogPlay {
  const put = board.pegs.map(() => null);
  return {
    board,
    put,
    out: null,
    from: 0,
    belts: board.belts,
    hold: nextHold(board, put, null),
    runs: board.live,
    misses: 0,
    wrong: [],
    shown: 0,
    solved: false,
  };
}
/** What can go on from here: the same size again if there is one, or else another. */
function nextHold(board: Board, put: Put, before: Size | null): Size | null {
  if (before && leftOf(board, put, before) > 0) return before;
  return SIZES.find((size) => leftOf(board, put, size) > 0) ?? null;
}
export const nowOf = ({ board, put, out, belts, from }: CogPlay): Run =>
  run(spotsOf(board, put, out), belts, from);

/** One cog more, or one less, may be all that was missing. */
const seen = (play: CogPlay): CogPlay =>
  play.runs && works({ ...play.board, belts: play.belts }, play.put, play.out, play.from)
    ? { ...play, solved: true }
    : play;

export const holdCog = (play: CogPlay, size: Size): CogPlay =>
  play.solved || leftOf(play.board, play.put, size) < 1 ? play : { ...play, hold: size };
/** A tap on a peg puts the cog up, if there is room; a tap on a cog that is there takes it away. */
export function tapPeg(play: CogPlay, peg: number): CogPlay {
  const { board, put, hold, solved } = play;
  if (solved || board.kind !== 'set' || put[peg] === undefined) return play;
  const size = put[peg] ? null : hold;
  if (!put[peg] && (!size || !fits(board, put, peg, size))) return play;
  const now = put.map((one, n) => (n === peg ? size : one));
  // Where rounds are counted, the hamster stops and counts anew.
  const runs = play.runs && !board.rounds;
  return seen({ ...play, runs, put: now, hold: nextHold(board, now, put[peg] ?? hold), shown: 0 });
}
/** Takes a cog out, or puts it back. Only one at a time is out. */
export function takeOut(play: CogPlay, cog: number): CogPlay {
  if (play.solved || play.board.kind !== 'take' || !loose(play.board).includes(cog)) return play;
  return seen({ ...play, out: play.out === cog ? null : cog, shown: 0 });
}
/** The hamster hops onto another cog. */
export function sendTo(play: CogPlay, cog: number): CogPlay {
  const { solved, board, from } = play;
  if (solved || board.kind !== 'seat' || cog === from || !perches(board).includes(cog)) return play;
  return seen({ ...play, from: cog, shown: 0 });
}
/** Crosses a belt, or uncrosses it. */
export function twistBelt(play: CogPlay, belt: number): CogPlay {
  if (play.solved || play.board.kind !== 'twist' || !play.belts[belt]) return play;
  const belts = play.belts.map((one, n) => (n === belt ? { ...one, crossed: !one.crossed } : one));
  return seen({ ...play, belts, shown: 0 });
}
/** Something is different from how the machine stood there. */
function changed({ board, put, out, from, belts }: CogPlay): boolean {
  if (board.kind === 'set') return put.some(Boolean);
  if (board.kind === 'take') return out !== null;
  if (board.kind === 'seat') return from !== 0;
  return board.kind === 'twist' && belts.some(({ crossed }, n) => crossed !== board.belts[n]!.crossed); // prettier-ignore
}
/** There is something to try out. */
export const canRun = (play: CogPlay): boolean => !play.runs && !play.solved && changed(play);
export function sendHamster(play: CogPlay): CogPlay {
  if (!canRun(play)) return play;
  const now = seen({ ...play, runs: true, shown: 0 });
  return now.solved ? now : { ...now, misses: play.misses + 1 };
}
/** What is right when something is to be said before it runs. */
export const rightOf = (board: Board): number =>
  board.kind === 'count' ? roundsOf(board) : answerOf(board);
/** This one, or so often, says the child. Only then the hamster runs. */
export function say(play: CogPlay, answer: number): CogPlay {
  const { board, solved, wrong } = play;
  const asks = board.kind === 'pick' || board.kind === 'count';
  if (solved || !asks || wrong.includes(answer)) return play;
  return answer === rightOf(board)
    ? { ...play, runs: true, solved: true }
    : { ...play, misses: play.misses + 1, wrong: [...wrong, answer] };
}

/** Why the machine does not please yet: the first trouble there is, and whose. */
export function whyNot(play: CogPlay): { readonly trouble: Trouble; readonly who: number } | null {
  const now = nowOf(play);
  for (const dancer of play.board.dancers) {
    const trouble = troubleOf(dancer, now, play.board.rounds);
    if (trouble) return { trouble, who: dancer.who };
  }
  return null;
}

/**
 * The cogs that may tell their way, from the hamster on. When it is to be found out who turns the
 * right way, nobody's own cog does, and only the first ones: the rest is the child's to think.
 */
export function tellers(play: CogPlay): readonly number[] {
  const { board } = play;
  const { steps } = nowOf(play);
  const row = steps
    .flatMap((step, n) => (step ? [{ n, step }] : []))
    .sort((a, b) => a.step - b.step || a.n - b.n)
    .map(({ n }) => n);
  if (board.kind !== 'pick' || !ABOUT_WAYS.includes(board.ask)) return row;
  return row.filter((n) => !board.dancers.some(({ at }) => at === n)).slice(0, 2);
}
/** What is asked can be followed from cog to cog. */
const ABOUT_WAYS: readonly Board['ask'][] = ['way', 'still', 'moves'];
/** It is only about how fast somebody turns: then teeth help, and arrows do not. */
export const aboutSpeed = ({ kind, ask, dancers }: Board): boolean =>
  kind === 'count' ||
  (kind === 'pick' && !ABOUT_WAYS.includes(ask)) ||
  ((kind === 'set' || kind === 'seat') &&
    dancers.some(({ pace, times }) => pace || times) &&
    !dancers.some(({ way }) => way));
/** One more cog says which way it turns; where it is about speed they all show their teeth at once. */
export const helpFor = (play: CogPlay): CogPlay =>
  play.solved
    ? play
    : { ...play, shown: Math.min(play.shown + 1, Math.max(1, tellers(play).length)) };

// ---- Points, stars and the clock -------------------------------------------------------------------------

export const TOY_POINTS = 20;
export const CLEAN_POINTS = 10;
export const CLOCK_POINTS = 15;
/** Right at once, and without help. Where everything turns all the time, there is no wrong try. */
export const isClean = (play: CogPlay, helped: boolean): boolean => !play.misses && !helped;
export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const share = clean.filter(Boolean).length / clean.length;
  return share >= 0.75 ? 3 : share >= 0.5 ? 2 : 1;
}

export type CogPace = 'off' | 'relaxed' | 'normal' | 'fast';
/** How much of the usual time there is until the box winds down. */
export const COG_PACES = [
  { id: 'off', label: 'paceOff', share: 0 },
  { id: 'relaxed', label: 'paceRelaxed', share: 1.7 },
  { id: 'normal', label: 'paceNormal', share: 1 },
  { id: 'fast', label: 'paceFast', share: 0.6 },
] as const satisfies readonly { id: CogPace; label: string; share: number }[];
export const parseCogPace = (value: unknown): CogPace =>
  COG_PACES.find(({ id }) => id === value)?.id ?? 'off';

/** The seconds a machine needs at the normal pace: a look round, and then cog after cog. */
const usual = ({ kind, cogs, pegs, belts, dancers }: Board): number =>
  12 +
  cogs.length * (cogs.some(({ floor }) => floor) ? 4 : 2) +
  belts.length * (kind === 'twist' ? 7 : 3) +
  pegs.length * 3 +
  (kind === 'set' ? dancers.length * 5 : kind === 'pick' ? 0 : 6);
export const toySeconds = (pace: CogPace, board: Board): number =>
  Math.round((COG_PACES.find(({ id }) => id === pace)!.share * usual(board)) / 5) * 5;
