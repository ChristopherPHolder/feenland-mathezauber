import {
  allAwake,
  awake,
  type Board,
  flip,
  type Setting,
  settingOf,
  type Tilt,
  type Trace,
  trace,
} from './ray-optics';

/** The rules of The Sunbeam Palace, without a page: one hall, and how far the child has got. */
export interface RayPlay extends Setting {
  readonly board: Board;
  /** The shutter is open. After a try that went wrong it stays open. */
  readonly open: boolean;
  /** So often the light came in and somebody still slept (or the bat did not). */
  readonly misses: number;
  /** The animals that were tapped and are not the one, when guessing. */
  readonly wrong: readonly number[];
  /** How many pieces of the way have been shown to whoever asked. */
  readonly shown: number;
  readonly solved: boolean;
}
export const startPlay = (board: Board): RayPlay => ({
  ...settingOf(board),
  board,
  open: board.open,
  misses: 0,
  wrong: [],
  shown: 0,
  solved: false,
});
export const lightOf = (play: RayPlay): Trace => trace(play.board, play);
export const mirrorsLeft = ({ board, put }: RayPlay): number =>
  board.hand - put.filter(Boolean).length;

/** Turning a mirror, or putting one up, may be all that was missing. */
const seen = (play: RayPlay): RayPlay =>
  play.open && allAwake(play.board, lightOf(play)) ? { ...play, solved: true } : play;

export function turnMirror(play: RayPlay, n: number): RayPlay {
  if (play.solved || play.board.kind === 'guess' || !play.tilts[n]) return play;
  return seen({
    ...play,
    shown: 0,
    tilts: play.tilts.map((tilt, k) => (k === n ? flip(tilt) : tilt)),
  });
}
const AFTER = new Map<Tilt | null, Tilt | null>([[null, '/'], ['/', '\\'], ['\\', null]]); // prettier-ignore
/** A tap on a stand puts a mirror up, the next one turns it, and the third takes it away again. */
export function tapStand(play: RayPlay, n: number): RayPlay {
  const now = play.put[n];
  if (play.solved || now === undefined || (now === null && !mirrorsLeft(play))) return play;
  return seen({ ...play, shown: 0, put: play.put.map((one, k) => (k === n ? AFTER.get(one)! : one)) }); // prettier-ignore
}
/** Enough mirrors are up to let the light in. */
export const canOpen = (play: RayPlay): boolean =>
  !play.open && !play.solved && play.board.kind !== 'guess';
/** The shutter opens, and light shows whether it was thought out well. */
export function openShutter(play: RayPlay): RayPlay {
  if (!canOpen(play)) return play;
  const now = seen({ ...play, open: true, shown: 0 });
  return now.solved ? now : { ...now, misses: play.misses + 1 };
}
/** This animal will wake up, says the child. Only then the light comes in. */
export function guess(play: RayPlay, statue: number): RayPlay {
  const { board, solved, wrong } = play;
  if (solved || board.kind !== 'guess' || !board.statues[statue] || wrong.includes(statue)) return play; // prettier-ignore
  return awake(board, lightOf(play))[statue]
    ? { ...play, open: true, solved: true }
    : { ...play, misses: play.misses + 1, wrong: [...wrong, statue] };
}

/** How far help may show the way of the light: when guessing never so far that nothing is left to think. */
export function mostShown(play: RayPlay): number {
  const legs = lightOf(play).legs.length;
  return play.board.kind === 'guess' ? Math.max(1, Math.floor(legs / 2)) : legs;
}
/** One more piece of the way that light would take now. */
export const helpFor = (play: RayPlay): RayPlay =>
  play.solved || play.open
    ? { ...play, shown: Math.max(1, play.shown) }
    : { ...play, shown: Math.min(play.shown + 1, mostShown(play)) };

// ---- Points, stars and the clock -------------------------------------------------------------------------

export const HALL_POINTS = 20;
export const CLEAN_POINTS = 10;
export const SUN_POINTS = 15;
/** Right at once, and without help. */
export const isClean = (play: RayPlay, helped: boolean): boolean => !play.misses && !helped;
export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const share = clean.filter(Boolean).length / clean.length;
  return share >= 0.75 ? 3 : share >= 0.5 ? 2 : 1;
}

export type RayPace = 'off' | 'relaxed' | 'normal' | 'fast';
/** How much of the usual time there is until sunset. */
export const RAY_PACES = [
  { id: 'off', label: 'paceOff', share: 0 },
  { id: 'relaxed', label: 'paceRelaxed', share: 1.7 },
  { id: 'normal', label: 'paceNormal', share: 1 },
  { id: 'fast', label: 'paceFast', share: 0.6 },
] as const satisfies readonly { id: RayPace; label: string; share: number }[];
export const parseRayPace = (value: unknown): RayPace =>
  RAY_PACES.find(({ id }) => id === value)?.id ?? 'off';

/** The seconds a hall needs at the normal pace: a look round, and then mirror after mirror. */
const usual = ({ kind, mirrors, stands, hand, bats, crystals, glasses }: Board): number =>
  10 + (mirrors.length + stands.length) * 3.5 + (kind === 'guess' ? 0 : 6) + hand * 6 + (bats.length + crystals.length + glasses.length) * 3; // prettier-ignore
export const hallSeconds = (pace: RayPace, board: Board): number =>
  Math.round((RAY_PACES.find(({ id }) => id === pace)!.share * usual(board)) / 5) * 5;
