import { pick, type Random, randomInt, shuffle } from '../../core/random';
import {
  allWings,
  alike,
  FEATURES,
  type Feature,
  keyOf,
  matchOf,
  planeOf,
  spreadOf,
  thirdOf,
  triosIn,
  valueOf,
  type Wing,
} from './ball-wings';

/**
 * third: two are dancing already, who fits? find: exactly one trio is in the garden. whether: one or
 * none at all. clear: trio after trio. rival: the same, in turn with Nox the owl moth.
 */
export type TaskKind = 'third' | 'find' | 'whether' | 'clear' | 'rival';

export interface BallTask {
  readonly kind: TaskKind;
  /** The features that are not the same on all of them. */
  readonly features: readonly Feature[];
  /** Who sits in the garden when it begins. */
  readonly field: readonly Wing[];
  /** third: these two dance already. */
  readonly pair: readonly [Wing, Wing] | null;
  /** So many trios, and it is done. 0: there is none, and to say so is the answer. */
  readonly want: number;
  /** New ones come where a trio has left. */
  readonly refills: boolean;
}
/** The films: how a kind of level is played. */
export type BallFilm = 'third' | 'find' | 'clear' | 'rival' | 'whether';

export interface BallStage {
  readonly stage: number;
  readonly kind: TaskKind;
  readonly film: BallFilm;
  /** With so many features. */
  readonly features: number;
  readonly tasks: number;
  /** So many in the garden. */
  readonly field: number;
  /** So many features of the trio are all different, at least and at most. */
  readonly spread: readonly [number, number];
  readonly want: number;
  readonly refills: boolean;
  /** rival: how often Nox sees a trio when it is its turn. */
  readonly sharp: number;
  /** Seconds for one trio on the normal pace. */
  readonly seconds: number;
}
const stage = (
  kind: TaskKind,
  features: number,
  field: number,
  tasks: number,
  seconds: number,
  spread: readonly [number, number],
  more: Partial<Pick<BallStage, 'want' | 'refills' | 'sharp' | 'film'>> = {},
) => ({
  kind,
  film: kind as BallFilm,
  features,
  field,
  tasks,
  seconds,
  spread,
  want: 1,
  refills: false,
  sharp: 0,
  ...more,
});

export const ballStages: readonly BallStage[] = [
  // Who may dance with these two?
  stage('third', 2, 3, 6, 15, [1, 1]),
  stage('third', 2, 4, 6, 18, [1, 2]),
  stage('third', 3, 4, 6, 25, [1, 3]),
  // One trio is somewhere in the garden.
  stage('find', 2, 5, 5, 30, [1, 2]),
  stage('find', 3, 6, 5, 40, [1, 2]),
  stage('find', 3, 8, 4, 60, [1, 3]),
  // Trio after trio, until the garden is empty.
  stage('clear', 2, 9, 2, 40, [1, 2], { want: 3 }),
  stage('clear', 3, 9, 2, 50, [1, 3], { want: 3 }),
  stage('clear', 3, 9, 1, 60, [1, 3], { want: 6, refills: true }),
  // In turn with somebody else who is looking for trios.
  stage('rival', 3, 9, 1, 45, [1, 3], { want: 7, refills: true, sharp: 0.55 }),
  stage('rival', 3, 12, 1, 35, [1, 3], { want: 9, refills: true, sharp: 0.85 }),
  // Four features, and gardens where nobody fits.
  stage('third', 4, 5, 6, 40, [1, 4]),
  stage('whether', 3, 6, 6, 45, [1, 3]),
  stage('clear', 4, 12, 1, 80, [1, 4], { want: 5, refills: true }),
].map((one, index) => ({ stage: index + 1, ...one }));
export const ballStage = (id: string | null | undefined): BallStage | undefined =>
  ballStages.find(({ stage }) => id === `ball-${stage}`);

const within = (n: number, [from, to]: readonly [number, number]) => n >= from && n <= to;
/** What the features that a level leaves out look like: the same on all of them, but not always so. */
const baseOf = (features: number, random: Random): Wing =>
  // Without the hats as a feature nobody wears one: it would be one more thing to look at.
  [0, 0, randomInt(random, 0, 2), 0].map((value, n) =>
    n < features ? 0 : value,
  ) as unknown as Wing;

function trioOf(level: BallStage, all: readonly Wing[], random: Random): [Wing, Wing, Wing] {
  for (;;) {
    const [a, b] = shuffle(random, all) as [Wing, Wing];
    const trio: [Wing, Wing, Wing] = [a, b, thirdOf(a, b)];
    if (within(spreadOf(trio), level.spread)) return trio;
  }
}

function thirdTask(level: BallStage, random: Random): Pick<BallTask, 'field' | 'pair'> {
  const all = allWings(level.features, baseOf(level.features, random));
  const [a, b, right] = trioOf(level, all, random);
  const used = FEATURES.slice(0, level.features);
  // A twin of one that dances already may come too: two alike and another one do not fit.
  const others = all.filter((one) => !alike(one, right));
  const wrongOf = (one: Wing) => used.filter((feature) => matchOf([a, b, one], feature) === 'odd');
  // One that is wrong in each feature alone, so that every feature has to be looked at.
  const near = shuffle(random, used).flatMap((feature) => {
    const some = others.filter((one) => {
      const wrong = wrongOf(one);
      return wrong.length === 1 && wrong[0] === feature;
    });
    return some.length ? [pick(random, some)] : [];
  });
  const rest = shuffle(
    random,
    others.filter((one) => !near.includes(one)),
  );
  const field = shuffle(random, [right, ...[...near, ...rest].slice(0, level.field - 1)]);
  return { pair: [a, b], field };
}
/** A garden with so many trios in it: none, or exactly one. */
function gardenOf(level: BallStage, trios: 0 | 1, random: Random): readonly Wing[] {
  const all = allWings(level.features, baseOf(level.features, random));
  for (;;) {
    const field: Wing[] = trios ? trioOf(level, all, random) : [];
    for (const one of shuffle(random, all)) {
      if (field.length === level.field) return shuffle(random, field);
      if (field.some((there) => alike(there, one))) continue;
      if (triosIn([...field, one]).length === trios) field.push(one);
    }
  }
}
/** Nine that always empty to the last one. Every feature of the level is at work in them. */
function planeFor(level: BallStage, random: Random): readonly Wing[] {
  const { features } = level;
  const all = allWings(features);
  for (;;) {
    const [from, one, two] = shuffle(random, all) as [Wing, Wing, Wing];
    const field = planeOf(from, one, two);
    const varied = FEATURES.slice(0, features).every(
      (feature) => new Set(field.map((wing) => valueOf(wing, feature))).size === 3,
    );
    if (new Set(field.map(keyOf)).size === 9 && varied) return shuffle(random, field);
  }
}
/** As many as the garden holds, with a trio among them. */
function openGarden(level: BallStage, random: Random): readonly Wing[] {
  const all = allWings(level.features);
  for (;;) {
    const field = shuffle(random, all).slice(0, level.field);
    if (triosIn(field).length) return field;
  }
}

/** One task of a level. */
export function openTask(level: BallStage, random: Random, none = false): BallTask {
  const { kind, want, refills } = level;
  const base = {
    kind,
    want: none ? 0 : want,
    refills,
    features: FEATURES.slice(0, level.features),
    pair: null,
  };
  switch (kind) {
    case 'third':
      return { ...base, ...thirdTask(level, random) };
    case 'find':
    case 'whether':
      return { ...base, field: gardenOf(level, none ? 0 : 1, random) };
    case 'clear':
      return { ...base, field: refills ? openGarden(level, random) : planeFor(level, random) };
    case 'rival':
      return { ...base, field: openGarden(level, random) };
  }
}
/** What there is to do in a round. In half of the gardens of `whether` nobody fits. */
export function openRound(level: BallStage, random: Random): readonly BallTask[] {
  const none =
    level.kind === 'whether'
      ? shuffle(
          random,
          Array.from({ length: level.tasks }, (_, n) => n % 2 === 0),
        )
      : [];
  return Array.from({ length: level.tasks }, (_, n) => openTask(level, random, none[n]));
}

/**
 * New ones for the empty places. Nobody comes twice while the other one is still here, and there is
 * always a trio among them.
 */
export function refill(
  field: readonly (Wing | null)[],
  features: number,
  random: Random,
): readonly (Wing | null)[] {
  const here = new Set(field.flatMap((wing) => (wing ? [keyOf(wing)] : [])));
  const others = allWings(features).filter((wing) => !here.has(keyOf(wing)));
  for (;;) {
    const fresh = shuffle(random, others);
    const next = field.map((wing) => wing ?? fresh.pop() ?? null);
    if (triosIn(next).length) return next;
  }
}
