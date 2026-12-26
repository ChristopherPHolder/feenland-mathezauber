import { stagesFrom } from '../../core/level-cards';
import type { MessageKey } from '../../core/messages';
import { pick, type Random, randomInt, shuffle } from '../../core/random';
import {
  allWings,
  alike,
  FEATURES,
  type Feature,
  fits,
  keyOf,
  matchOf,
  planeOf,
  spreadOf,
  thirdOf,
  type Trio,
  triosIn,
  valueOf,
  type Wing,
} from './ball-wings';
import { ballLevels } from './ball-cards';

/**
 * third: two are dancing already, who fits? partner: one is, and wants two. swap: three are, and one of
 * them is wrong. find: exactly one trio is in the garden. wish: several are, and one is what the moon
 * would like to see. whether: one or none at all. clear: trio after trio. plan: the same, and nobody
 * may be left over. rival: in turn with Nox the owl moth.
 */
export type TaskKind =
  | 'third'
  | 'partner'
  | 'swap'
  | 'find'
  | 'wish'
  | 'whether'
  | 'clear'
  | 'plan'
  | 'rival';
/** What the moon would like to see in a feature. */
export type Wish = Readonly<Partial<Record<Feature, 'same' | 'different'>>>;

export interface BallTask {
  readonly kind: TaskKind;
  /** The features that are not the same on all of them. */
  readonly features: readonly Feature[];
  /** Who sits in the garden when it begins. */
  readonly field: readonly Wing[];
  /** They dance already and stay: two of them for `third`, one for `partner`. */
  readonly there: readonly Wing[];
  /** swap: places of the three who dance when it begins. They are part of the garden. */
  readonly wrong: readonly number[];
  readonly wish: Wish | null;
  /** So many trios, and it is done. 0: there is none, and to say so is the answer. */
  readonly want: number;
  /** New ones come where a trio has left. */
  readonly refills: boolean;
  /** Three that are different in everything light two lanterns. */
  readonly gold: boolean;
  /** Seconds for one trio on the normal pace. */
  readonly seconds: number;
}
/** The films: how a kind of level is played. */
export type BallFilm = TaskKind | 'gold';
export const filmOf = ({ kind, gold }: Pick<BallTask, 'kind' | 'gold'>): BallFilm =>
  gold ? 'gold' : kind;

export interface BallStage {
  /** The number in its id. */
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
  readonly kind: TaskKind;
  /** With so many features. */
  readonly features: number;
  readonly tasks: number;
  /** So many in the garden. */
  readonly field: number;
  /** So many features of the trio are all different, at least and at most. */
  readonly spread: readonly [number, number];
  readonly want: number;
  readonly refills: boolean;
  readonly gold: boolean;
  /** rival: how often Nox sees a trio when it is its turn. */
  readonly sharp: number;
  readonly seconds: number;
  /** A mixed ball: every task has rules of its own. */
  readonly parts: readonly Rules[];
}
type Rules = Omit<BallStage, 'stage' | 'group' | 'example' | 'parts'>;
const stage = (
  kind: TaskKind,
  features: number,
  field: number,
  tasks: number,
  seconds: number,
  spread: readonly [number, number],
  more: Partial<Pick<BallStage, 'want' | 'refills' | 'sharp' | 'gold'>> = {},
): Rules => ({
  kind,
  features,
  field,
  tasks,
  seconds,
  spread,
  want: 1,
  refills: false,
  sharp: 0,
  gold: false,
  ...more,
});

/** The rules of the levels, by the number in their id. In which order they come is in `ball-cards.ts`. */
const RULES: readonly Omit<BallStage, 'group' | 'example'>[] = [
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
  // One dances alone; three dance, and one of them does not belong there.
  stage('partner', 2, 5, 5, 25, [1, 2]),
  stage('swap', 2, 7, 5, 35, [1, 2]),
  // The moon would like to see something.
  stage('wish', 3, 8, 5, 50, [1, 3]),
  // Everybody has to dance: not every trio that fits is a good one.
  stage('plan', 3, 9, 2, 70, [1, 3], { want: 3 }),
  // Three that are different in everything count twice.
  stage('rival', 3, 10, 1, 45, [1, 3], { want: 9, refills: true, sharp: 0.7, gold: true }),
  // Something else every time.
  {
    ...stage('partner', 4, 7, 6, 60, [1, 4]),
    parts: [
      stage('partner', 4, 7, 1, 50, [2, 4]),
      stage('swap', 3, 7, 1, 50, [1, 3]),
      stage('wish', 3, 9, 1, 55, [1, 3]),
      stage('third', 4, 6, 1, 45, [3, 4]),
      stage('whether', 3, 7, 1, 55, [1, 3]),
      stage('plan', 3, 9, 1, 70, [1, 3], { want: 3 }),
    ],
  },
].map((one, index) => ({ parts: [], ...one, stage: index + 1 }));
/** The levels in the order they are played. */
export const ballStages = stagesFrom<BallStage>(ballLevels, RULES);
export const ballStage = (id: string | null | undefined): BallStage | undefined =>
  ballStages.find(({ stage }) => id === `ball-${stage}`);

const within = (n: number, [from, to]: readonly [number, number]) => n >= from && n <= to;
/** What the features that a level leaves out look like: the same on all of them, but not always so. */
const baseOf = (features: number, random: Random): Wing =>
  // Without the hats as a feature nobody wears one: it would be one more thing to look at.
  [0, 0, randomInt(random, 0, 2), 0].map((value, n) =>
    n < features ? 0 : value,
  ) as unknown as Wing;

function trioOf(level: Rules, all: readonly Wing[], random: Random): [Wing, Wing, Wing] {
  for (;;) {
    const [a, b] = shuffle(random, all) as [Wing, Wing];
    const trio: [Wing, Wing, Wing] = [a, b, thirdOf(a, b)];
    if (within(spreadOf(trio), level.spread)) return trio;
  }
}

function thirdTask(level: Rules, random: Random): Pick<BallTask, 'field' | 'there'> {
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
  return { there: [a, b], field };
}
/** A garden with so many trios in it: none, or exactly one. */
function gardenOf(level: Rules, trios: 0 | 1, random: Random): readonly Wing[] {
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
function planeFor(level: Rules, random: Random): readonly Wing[] {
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
/** Three that are different in everything are here, and three that are not. */
function hasGold(field: readonly (Wing | null)[], features: number): boolean {
  const all = triosIn(field).map((places) =>
    spreadOf(places.map((n) => field[n]!) as unknown as Trio),
  );
  return all.includes(features) && all.some((spread) => spread < features);
}
/** As many as the garden holds, with a trio among them. */
function openGarden(level: Rules, random: Random): readonly Wing[] {
  const all = allWings(level.features);
  for (;;) {
    const field = shuffle(random, all).slice(0, level.field);
    if (level.gold ? hasGold(field, level.features) : triosIn(field).length) return field;
  }
}

/** One dances, and exactly two of the others go with it. */
function partnerTask(level: Rules, random: Random): Pick<BallTask, 'field' | 'there'> {
  const all = allWings(level.features, baseOf(level.features, random));
  const [alone, ...two] = trioOf(level, all, random);
  const field: Wing[] = [...two];
  for (const one of shuffle(random, all)) {
    if (field.length === level.field) break;
    if (alike(one, alone) || field.some((other) => alike(other, one))) continue;
    // Somebody whose own third is not here either.
    if (!field.some((other) => alike(other, thirdOf(alone, one)))) field.push(one);
  }
  return { there: [alone], field: shuffle(random, field) };
}
/** Three dance, and it is right when exactly one of them changes places with exactly one other. */
function swapTask(level: Rules, random: Random): Pick<BallTask, 'field' | 'wrong'> {
  const all = allWings(level.features, baseOf(level.features, random));
  for (;;) {
    const [a, b, right] = trioOf(level, all, random);
    const others = shuffle(
      random,
      all.filter((one) => ![a, b, right].some((here) => alike(here, one))),
    );
    const field = shuffle(random, [a, b, right, ...others.slice(0, level.field - 3)]);
    const at = (one: Wing) => field.findIndex((other) => alike(one, other));
    const wrong = shuffle(random, [at(a), at(b), at(others[0]!)]);
    const task = { kind: 'swap', there: [], wrong, wish: null } as const;
    // Not odd in everything: then there is something on the card that is right already.
    const odd = FEATURES.filter(
      (feature) => matchOf(wrong.map((n) => field[n]!) as unknown as Trio, feature) === 'odd',
    ).length;
    if (odd <= Math.max(1, level.features - 1) && answersIn(task, field).length === 1)
      return { field, wrong };
  }
}
/** Several trios, and the moon wants the one that nobody can mistake for another. */
function wishTask(level: Rules, random: Random, features: 1 | 2): Pick<BallTask, 'field' | 'wish'> {
  const all = allWings(level.features, baseOf(level.features, random));
  for (;;) {
    const field = shuffle(random, all).slice(0, level.field);
    const trios = triosIn(field);
    if (trios.length < 2 || trios.length > 4) continue;
    const trio = pick(random, trios).map((n) => field[n]!) as unknown as Trio;
    const wish: Wish = Object.fromEntries(
      shuffle(random, FEATURES.slice(0, level.features))
        .slice(0, features)
        .map((feature) => [feature, matchOf(trio, feature)]),
    );
    if (trios.filter((places) => grants(wish, places, field)).length === 1) return { field, wish };
  }
}
/** Three trios for nine. Somewhere among them is another one, and after that somebody stays sitting. */
function planTask(level: Rules, random: Random): readonly Wing[] {
  const all = allWings(level.features);
  for (;;) {
    const field: Wing[] = [];
    while (field.length < level.field) {
      const trio = trioOf(level, all, random);
      if (!trio.some((one) => field.some((other) => alike(one, other)))) field.push(...trio);
    }
    const mixed = shuffle(random, field);
    const trios = triosIn(mixed);
    const good = trios.filter((trio) => empties(without(mixed, trio)));
    if (trios.length <= 6 && trios.length - good.length >= 1) return mixed;
  }
}

// ---- What is right --------------------------------------------------------------------------------------

const without = (field: readonly (Wing | null)[], gone: readonly number[]) =>
  field.map((wing, n) => (gone.includes(n) ? null : wing));
/** Whether everybody here can dance, three by three. */
export function empties(field: readonly (Wing | null)[]): boolean {
  const first = field.findIndex((wing) => wing);
  if (first < 0) return true;
  return triosIn(field).some((trio) => trio.includes(first) && empties(without(field, trio)));
}
/** Whether a trio is as the moon would like to see it. */
export const grants = (
  wish: Wish,
  places: readonly number[],
  field: readonly (Wing | null)[],
): boolean => {
  const trio = places.map((n) => field[n]!) as unknown as Trio;
  return FEATURES.every((feature) => !wish[feature] || wish[feature] === matchOf(trio, feature));
};
/**
 * Everybody whom the child may call to the floor now: one place for `third`, two for `partner`, and
 * all three of the trio otherwise.
 */
export function answersIn(
  { kind, there, wrong, wish }: Pick<BallTask, 'kind' | 'there' | 'wrong' | 'wish'>,
  field: readonly (Wing | null)[],
): readonly (readonly number[])[] {
  const at = field.flatMap((wing, n) => (wing ? [n] : []));
  switch (kind) {
    case 'third':
      return at.flatMap((n) => (fits([there[0]!, there[1]!, field[n]!]) ? [[n]] : []));
    case 'partner':
      return at.flatMap((n) =>
        at.flatMap((k) => (k > n && fits([there[0]!, field[n]!, field[k]!]) ? [[n, k]] : [])),
      );
    case 'swap':
      return triosIn(field).filter((trio) => trio.filter((n) => wrong.includes(n)).length === 2);
    case 'wish':
      return triosIn(field).filter((trio) => grants(wish!, trio, field));
    case 'plan':
      return triosIn(field).filter((trio) => empties(without(field, trio)));
    default:
      return triosIn(field);
  }
}

/** One task of a level. Later wishes (`n`) are longer. */
function openTask(level: Rules, random: Random, none = false, n = 0): BallTask {
  const { kind, want, refills, gold, seconds } = level;
  const base = {
    kind,
    want: none ? 0 : want,
    refills,
    features: FEATURES.slice(0, level.features),
    there: [],
    wrong: [],
    wish: null,
    gold,
    seconds,
  };
  switch (kind) {
    case 'third':
      return { ...base, ...thirdTask(level, random) };
    case 'partner':
      return { ...base, ...partnerTask(level, random) };
    case 'swap':
      return { ...base, ...swapTask(level, random) };
    case 'wish':
      return { ...base, ...wishTask(level, random, n < 2 ? 1 : 2) };
    case 'plan':
      return { ...base, field: planTask(level, random) };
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
  if (level.parts.length)
    return level.parts.map((part) =>
      openTask(part, random, part.kind === 'whether' && random() < 0.5, 2),
    );
  const none =
    level.kind === 'whether'
      ? shuffle(
          random,
          Array.from({ length: level.tasks }, (_, n) => n % 2 === 0),
        )
      : [];
  return Array.from({ length: level.tasks }, (_, n) => openTask(level, random, none[n], n));
}

/**
 * New ones for the empty places. Nobody comes twice while the other one is still here, and there is
 * always a trio among them. `gold`: one that is different in everything, and another one.
 */
export function refill(
  field: readonly (Wing | null)[],
  features: number,
  random: Random,
  gold = false,
): readonly (Wing | null)[] {
  const here = new Set(field.flatMap((wing) => (wing ? [keyOf(wing)] : [])));
  const others = allWings(features).filter((wing) => !here.has(keyOf(wing)));
  for (;;) {
    const fresh = shuffle(random, others);
    const next = field.map((wing) => wing ?? fresh.pop() ?? null);
    if (gold ? hasGold(next, features) : triosIn(next).length) return next;
  }
}
