import { type Random, shuffle } from '../../core/random';
import { answersIn, type BallTask, empties, grants, refill } from './ball-stages';
import {
  type Feature,
  fits,
  type Match,
  matchOf,
  type Places,
  spreadOf,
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
  picked: task.wrong,
  found: [],
  misses: 0,
});

/** Who is on the dance floor. */
export const dancers = ({ task, field, picked }: BallPlay): readonly Wing[] => [
  ...task.there,
  ...picked.map((n) => field[n]!),
];
/** So many can still be called to the floor. */
export const roomLeft = (play: BallPlay): number => 3 - dancers(play).length;

/** A tap on a butterfly: it flies to the floor, or back to its flower. */
export function touch(play: BallPlay, place: number): BallPlay {
  if (!play.field[place]) return play;
  if (play.task.kind === 'swap') return change(play, place);
  if (play.picked.includes(place))
    return { ...play, picked: play.picked.filter((n) => n !== place) };
  return roomLeft(play) ? { ...play, picked: [...play.picked, place] } : play;
}

/** swap: one of the three may go, and another one comes in its place. */
function change(play: BallPlay, place: number): BallPlay {
  const { picked, task } = play;
  const { wrong } = task;
  // Whoever has left before is back then: only one of them may go.
  if (picked.includes(place)) return { ...play, picked: wrong.filter((n) => n !== place) };
  if (wrong.includes(place)) return { ...play, picked: wrong };
  return roomLeft(play) ? { ...play, picked: [...picked, place] } : play;
}
/** Nobody has been called to the floor or sent away from it. */
export const isUntouched = ({ picked, task }: BallPlay): boolean =>
  picked.length === task.wrong.length && picked.every((n) => task.wrong.includes(n));

export interface Verdict {
  readonly good: boolean;
  readonly matches: Readonly<Partial<Record<Feature, Match>>>;
  /** The first feature that is neither the same nor different, or not as the moon wishes. */
  readonly odd: Feature | null;
  /**
   * What is wrong: something is odd; they fit, and the moon wishes something else; they fit, and
   * somebody would be left over.
   */
  readonly why: 'odd' | 'wish' | 'left' | null;
  /** They light so many lanterns. */
  readonly lights: 1 | 2;
}
/** What the three on the floor look like together, or null when there are not three yet. */
export function judge(play: BallPlay): Verdict | null {
  const three = dancers(play);
  if (three.length < 3) return null;
  const trio = three as unknown as Trio;
  const { features, kind, wish, gold } = play.task;
  const matches: Partial<Record<Feature, Match>> = {};
  for (const feature of features) matches[feature] = matchOf(trio, feature);
  const odd = features.find((feature) => matches[feature] === 'odd') ?? null;
  const base = { matches, lights: gold && spreadOf(trio) === features.length ? 2 : 1 } as const;
  if (!fits(trio)) return { ...base, good: false, odd, why: 'odd' };
  if (wish && !grants(wish, play.picked, play.field)) {
    const other = features.find((feature) => wish[feature] && wish[feature] !== matches[feature])!;
    return { ...base, good: false, odd: other, why: 'wish' };
  }
  const rest = play.field.map((wing, n) => (play.picked.includes(n) ? null : wing));
  if (kind === 'plan' && !empties(rest)) return { ...base, good: false, odd: null, why: 'left' };
  return { ...base, good: true, odd: null, why: null };
}
/** They have danced and fly off. New ones come where the level has some. */
export function leave(play: BallPlay, who: Who, random: Random): BallPlay {
  const { task, picked } = play;
  const lights = Math.min(judge(play)?.lights ?? 1, task.want - play.found.length);
  const found = [...play.found, ...Array.from({ length: lights }, () => who)];
  const empty = play.field.map((wing, n) => (picked.includes(n) ? null : wing));
  const over = found.length >= task.want;
  const field =
    task.refills && !over ? refill(empty, task.features.length, random, task.gold) : empty;
  return { ...play, field, found, picked: [] };
}
export const isDone = ({ task, found }: BallPlay): boolean =>
  task.want > 0 && found.length >= task.want;
/** They do not fit: back to the flowers. */
export const goBack = (play: BallPlay): BallPlay => ({
  ...play,
  picked: play.task.wrong,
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
  const { field, task } = play;
  // Who danced from the beginning keeps the own flower.
  const free = field.flatMap((_, n) => (task.wrong.includes(n) ? [] : [n]));
  const mixed = shuffle(random, free);
  const next = [...field];
  free.forEach((n, k) => (next[n] = field[mixed[k]!]!));
  return { ...play, picked: task.wrong, field: next };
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
  if (task.kind === 'third') {
    const [a, b] = task.there as readonly [Wing, Wing];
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
  const answers = answersIn(task, field);
  if (task.kind === 'swap') {
    // The one who has to come in, and another one: who has to go stays the question.
    const right = answers[0]?.find((n) => !task.wrong.includes(n));
    const other = field.findIndex((one, n) => one && n !== right && !task.wrong.includes(n));
    return {
      places: right === undefined ? [] : [right, other].sort((a, b) => a - b),
      feature: null,
    };
  }
  // The trio that shares most with who is on the floor already.
  const shared = (trio: readonly number[]) => trio.filter((n) => play.picked.includes(n)).length;
  const best = [...answers].sort((one, other) => shared(other) - shared(one))[0];
  if (!best) return { places: [], feature: null };
  const order = [...best].sort(
    (one, other) => Number(play.picked.includes(other)) - Number(play.picked.includes(one)),
  );
  // Somebody always stays to be found.
  return { places: order.slice(0, more ? best.length - 1 : 1), feature: null };
}

// ---- Points, stars and the cloud -----------------------------------------------------------------------

export const SOLVED_POINTS = 15;
export const CLEAN_POINTS = 15;
export const CLOCK_POINTS = 10;
/** For every trio in a garden with several. */
export const TRIO_POINTS = 3;
/** A trio may be tried out once where there is a whole garden to look through. */
export const freeMisses = ({ kind }: Pick<BallTask, 'kind'>): number =>
  kind === 'third' || kind === 'whether' ? 0 : kind === 'rival' ? 9 : 1;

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
