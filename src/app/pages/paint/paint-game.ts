import {
  drive,
  isDone,
  isPainted,
  isStuck,
  isThere,
  mouths,
  openStreets,
  type Standing,
  startOf,
  type Town,
} from './paint-net';

/** The rules of Wet Paint!, without a page: one town, and how far the painting has got. */
export interface PaintPlay extends Standing {
  /** The truck whose turn it is. */
  readonly turn: number;
  /** So often there was no way on. */
  readonly stucks: number;
  readonly stuck: boolean;
  /** The white streets are counted at every corner. */
  readonly helped: boolean;
  readonly solved: boolean;
}
export const startPlay = (town: Town): PaintPlay => ({
  ...startOf(town),
  turn: 0,
  stucks: 0,
  stuck: false,
  helped: false,
  solved: false,
});

/** The child still has to say where to start. */
export const picksStart = ({ at, town, chosen }: PaintPlay): boolean =>
  at.includes(null) && !(town.choice && chosen === null);
/** The child still has to say which street is built or closed. */
export const picksStreet = ({ town, chosen }: PaintPlay): boolean =>
  !!town.choice && chosen === null;

export function standAt(play: PaintPlay, corner: number): PaintPlay {
  if (!picksStart(play) || !play.town.corners[corner]) return play;
  return { ...play, at: play.at.map((at) => at ?? corner) };
}
export const chooseStreet = (play: PaintPlay, street: number): PaintPlay =>
  picksStreet(play) && play.town.choice!.streets.includes(street)
    ? { ...play, chosen: street }
    : play;

export interface Outcome {
  readonly play: PaintPlay;
  readonly result: 'on' | 'stuck' | 'done' | 'none';
}
/** The truck paints this street. Another truck takes over when only that one can. */
export function paint(play: PaintPlay, street: number): Outcome {
  if (play.solved || play.stuck) return { play, result: 'none' };
  const trucks = [play.turn, ...play.at.map((_, n) => n).filter((n) => n !== play.turn)];
  const truck = trucks.find((n) => openStreets(play, n).includes(street));
  if (truck === undefined) return { play, result: 'none' };
  const now = drive(play, truck, street);
  const moved: PaintPlay = { ...play, ...now, turn: truck };
  if (isDone(moved)) return { play: { ...moved, solved: true }, result: 'done' };
  return isStuck(moved)
    ? { play: { ...moved, stuck: true, stucks: play.stucks + 1 }, result: 'stuck' }
    : { play: moved, result: 'on' };
}
export const turnTo = (play: PaintPlay, truck: number): PaintPlay =>
  play.solved || play.at[truck] === undefined ? play : { ...play, turn: truck };

/** One street back: the paint is washed off again. Then the start, then the street that was chosen. */
export function back(play: PaintPlay): PaintPlay {
  if (play.solved) return play;
  const last = play.trail.at(-1);
  if (last) {
    const trail = play.trail.slice(0, -1);
    // Not always where the last street began: that may be the other end of a tunnel.
    const stood = trail.filter(({ truck }) => truck === last.truck).at(-1)?.to ?? play.town.starts[last.truck]; // prettier-ignore
    const at = play.at.map((at, n) => (n === last.truck ? (stood ?? last.from) : at));
    return { ...play, stuck: false, turn: last.truck, trail, at };
  }
  if (play.town.starts.some((start, n) => start !== play.at[n]))
    return { ...play, at: play.town.starts };
  return play.chosen === null ? play : { ...play, chosen: null };
}
/** The rain washes everything off, and the child starts again. */
export const again = (play: PaintPlay): PaintPlay =>
  play.solved ? play : { ...play, ...startOf(play.town), turn: 0, stuck: false };
export const canGoBack = (play: PaintPlay): boolean => back(play) !== play;

/** Something to go on with: how many white streets meet at every corner. Never the way. */
export const helpFor = (play: PaintPlay): PaintPlay => ({ ...play, helped: true });
export const whiteAt = (play: PaintPlay): readonly number[] =>
  play.town.corners.map((_, corner) => {
    // Both ends of a tunnel are one corner.
    const here = mouths(play.town, corner);
    return play.town.streets.filter(
      ({ a, b }, n) =>
        (here.includes(a) || here.includes(b)) && isThere(play, n) && !isPainted(play, n),
    ).length;
  });

// ---- Points, stars and the clock -------------------------------------------------------------------------

export const TOWN_POINTS = 20;
export const CLEAN_POINTS = 10;
export const SUN_POINTS = 15;
/** Never stuck, and without help. Whoever notices in time may go back as often as they like. */
export const isClean = ({ stucks, helped }: PaintPlay): boolean => !stucks && !helped;
export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const share = clean.filter(Boolean).length / clean.length;
  return share >= 0.75 ? 3 : share >= 0.5 ? 2 : 1;
}

export type PaintPace = 'off' | 'relaxed' | 'normal' | 'fast';
/** How much of the usual time there is until the rain. */
export const PAINT_PACES = [
  { id: 'off', label: 'paceOff', share: 0 },
  { id: 'relaxed', label: 'paceRelaxed', share: 1.7 },
  { id: 'normal', label: 'paceNormal', share: 1 },
  { id: 'fast', label: 'paceFast', share: 0.6 },
] as const satisfies readonly { id: PaintPace; label: string; share: number }[];
export const parsePaintPace = (value: unknown): PaintPace =>
  PAINT_PACES.find(({ id }) => id === value)?.id ?? 'off';

/** The seconds a town needs at the normal pace: a look round, and then every street with a try or two. */
const usual = ({ streets, choice, tank, starts, colors, planks }: Town): number =>
  10 +
  streets.length * 4 +
  (choice || planks ? 14 : 0) +
  (tank || colors ? 10 : 0) +
  (starts.length > 1 ? 8 : 0);
export const townSeconds = (pace: PaintPace, town: Town): number =>
  Math.round((PAINT_PACES.find(({ id }) => id === pace)!.share * usual(town)) / 5) * 5;
