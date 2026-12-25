import type { Random } from '../../core/random';
import { type BallTask, refill } from './ball-stages';
import {
  type Feature,
  fits,
  type Match,
  matchOf,
  type Places,
  type Trio,
  triosIn,
  type Wing,
} from './ball-wings';

export type Who = 'me' | 'nox';
export interface BallPlay {
  readonly task: BallTask;
  readonly field: readonly (Wing | null)[];
  /** Places in the garden whose butterflies are on the dance floor, in this order. */
  readonly picked: readonly number[];
  /** Who has found every trio so far. */
  readonly found: readonly Who[];
  readonly misses: number;
}
export const startPlay = (task: BallTask): BallPlay => ({
  task,
  field: task.field,
  picked: [],
  found: [],
  misses: 0,
});

/** Who is on the dance floor. */
export const dancers = ({ task, field, picked }: BallPlay): readonly Wing[] => [
  ...(task.pair ?? []),
  ...picked.map((n) => field[n]!),
];
/** So many can still be called to the floor. */
export const roomLeft = (play: BallPlay): number => 3 - dancers(play).length;

/** A tap on a butterfly: it flies to the floor, or back to its flower. */
export function touch(play: BallPlay, place: number): BallPlay {
  if (!play.field[place]) return play;
  if (play.picked.includes(place))
    return { ...play, picked: play.picked.filter((n) => n !== place) };
  return roomLeft(play) ? { ...play, picked: [...play.picked, place] } : play;
}

export interface Verdict {
  readonly good: boolean;
  readonly matches: Readonly<Partial<Record<Feature, Match>>>;
  /** The first feature that is neither the same nor different. */
  readonly odd: Feature | null;
}
/** What the three on the floor look like together, or null when there are not three yet. */
export function judge(play: BallPlay): Verdict | null {
  const three = dancers(play);
  if (three.length < 3) return null;
  const trio = three as unknown as Trio;
  const { features } = play.task;
  return {
    good: fits(trio),
    matches: Object.fromEntries(features.map((feature) => [feature, matchOf(trio, feature)])),
    odd: features.find((feature) => matchOf(trio, feature) === 'odd') ?? null,
  };
}
/** They have danced and fly off. New ones come where the level has some. */
export function leave(play: BallPlay, who: Who, random: Random): BallPlay {
  const { task, picked } = play;
  const found = [...play.found, who];
  const empty = play.field.map((wing, n) => (picked.includes(n) ? null : wing));
  const over = found.length >= task.want;
  const field = task.refills && !over ? refill(empty, task.features.length, random) : empty;
  return { ...play, field, found, picked: [] };
}
export const isDone = ({ task, found }: BallPlay): boolean =>
  task.want > 0 && found.length >= task.want;
/** They do not fit: back to the flowers. */
export const goBack = (play: BallPlay): BallPlay => ({
  ...play,
  picked: [],
  misses: play.misses + 1,
});
export const countOf = ({ found }: BallPlay, who: Who): number =>
  found.filter((one) => one === who).length;

// ---- Nox ------------------------------------------------------------------------------------------------

/** What Nox does in its turn: it calls a trio, or it has not seen one. */
export const noxLooks = (play: BallPlay, sharp: number, random: Random): Places | null => {
  const trios = triosIn(play.field);
  return trios.length && random() < sharp ? trios[Math.floor(random() * trios.length)]! : null;
};

/** After the time is up a cloud is over the moon, and everybody sits somewhere else. */
export function mixUp(play: BallPlay, random: Random): BallPlay {
  const { field } = play;
  const order = field.map((_, n) => n);
  for (let n = order.length - 1; n > 0; n--) {
    const other = Math.floor(random() * (n + 1));
    [order[n], order[other]] = [order[other]!, order[n]!];
  }
  return { ...play, picked: [], field: order.map((n) => field[n]!) };
}

// ---- Help ----------------------------------------------------------------------------------------------

/** What the lantern lights up. Never everything that is still missing. */
export interface Help {
  readonly places: readonly number[];
  /** third: these fit in this one feature. */
  readonly feature: Feature | null;
}
export function helpFor(play: BallPlay, more: boolean): Help {
  const { task, field } = play;
  if (task.pair) {
    const [a, b] = task.pair;
    const perFeature = task.features
      .map((feature) => ({
        feature,
        places: field.flatMap((one, n) =>
          one && matchOf([a, b, one], feature) !== 'odd' ? [n] : [],
        ),
      }))
      // One alone would be the answer, and all of them would be no help.
      .filter(({ places }) => places.length > 1 && places.length < field.length)
      .sort((one, other) => one.places.length - other.places.length);
    const shown = perFeature[more ? 1 : 0] ?? perFeature[0];
    return shown ?? { places: [], feature: null };
  }
  // The trio that shares most with who is on the floor already.
  const trios = triosIn(field);
  const shared = (trio: Places) => trio.filter((n) => play.picked.includes(n)).length;
  const best = [...trios].sort((one, other) => shared(other) - shared(one))[0];
  if (!best) return { places: [], feature: null };
  const order = [...best].sort(
    (one, other) => Number(play.picked.includes(other)) - Number(play.picked.includes(one)),
  );
  return { places: order.slice(0, more ? 2 : 1), feature: null };
}

// ---- Points, stars and the cloud -----------------------------------------------------------------------

export const SOLVED_POINTS = 15;
export const CLEAN_POINTS = 15;
export const CLOCK_POINTS = 10;
/** For every trio in a garden with several. */
export const TRIO_POINTS = 3;
/** A trio may be tried out once where there is a whole garden to look through. */
export const freeMisses = ({ kind }: Pick<BallTask, 'kind'>): number =>
  kind === 'find' || kind === 'clear' ? 1 : kind === 'rival' ? 9 : 0;

export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const good = clean.filter(Boolean).length;
  if (good === clean.length) return 3;
  return good * 2 >= clean.length ? 2 : 1;
}

export type BallPace = 'off' | 'relaxed' | 'normal' | 'fast';
/** How much of the usual time there is before the cloud comes. */
export const BALL_PACES = [
  { id: 'off', label: 'paceOff', share: 0 },
  { id: 'relaxed', label: 'paceRelaxed', share: 1.6 },
  { id: 'normal', label: 'paceNormal', share: 1 },
  { id: 'fast', label: 'paceFast', share: 0.65 },
] as const satisfies readonly { id: BallPace; label: string; share: number }[];
export const parseBallPace = (value: unknown): BallPace =>
  BALL_PACES.find(({ id }) => id === value)?.id ?? 'off';
export const clockSeconds = (pace: BallPace, seconds: number): number =>
  Math.round(seconds * BALL_PACES.find(({ id }) => id === pace)!.share);
