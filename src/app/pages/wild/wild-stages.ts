import { pick, type Random, shuffle } from '../../core/random';
import { type Appetite, type Counts, fewest, runDay, total } from './wild-day';
import {
  EITHER,
  eatersHere,
  foodsHere,
  FOUR,
  isPlant,
  type KindId,
  type LandId,
  type Place,
  SHARED,
  STRANGERS,
  THREE,
  tierOf,
  TWO,
  WEB,
} from './wild-kinds';
import { TOTAL_STAGES } from './wild-levels';

/** What there is to do in one place. */
export type TaskSpec =
  /** Some hunters want to live here. Who else has to? `eats` is how much each of them needs. */
  | {
      readonly kind: 'settle';
      readonly from: readonly Place[];
      readonly hunters: number;
      readonly eats?: number;
      /** So much more room than the fewest need. */
      readonly spare: number;
    }
  /** Something is wrong here, and only so many changes are allowed. */
  | { readonly kind: 'fix'; readonly from: readonly Place[]; readonly changes: 1 | 2 }
  /** Who eats whom? From the plant to the hunter. */
  | { readonly kind: 'chain'; readonly from: readonly Place[]; readonly stranger?: true }
  /** A kind is gone: who is hungry now, and of whom will there be more? */
  | {
      readonly kind: 'gone';
      readonly from: readonly Place[];
      readonly asks: 'hungry' | 'more';
    };
export type FilmKind = 'settle' | 'chain' | 'gone' | 'more' | 'fix' | 'eats';
export interface WildStage {
  readonly stage: number;
  readonly film: FilmKind;
  readonly tasks: readonly TaskSpec[];
}
const settle = (from: readonly Place[], hunters: number, spare = 1, eats?: number): TaskSpec => ({
  kind: 'settle',
  from,
  hunters,
  spare,
  ...(eats ? { eats } : {}),
});
const chain = (from: readonly Place[]): TaskSpec => ({ kind: 'chain', from });
const stranger = (from: readonly Place[]): TaskSpec => ({ kind: 'chain', from, stranger: true });
const hungry = (from: readonly Place[]): TaskSpec => ({ kind: 'gone', from, asks: 'hungry' });
const more = (from: readonly Place[]): TaskSpec => ({ kind: 'gone', from, asks: 'more' });
const fix = (from: readonly Place[], changes: 1 | 2): TaskSpec => ({ kind: 'fix', from, changes });
const WEBS = [...EITHER, ...WEB, ...SHARED];

const STAGES: readonly Omit<WildStage, 'stage'>[] = [
  { film: 'settle', tasks: [settle(TWO, 1), settle(TWO, 2), settle(THREE, 1, 2), settle(THREE, 1)] }, // prettier-ignore
  { film: 'chain', tasks: [chain(THREE), chain(THREE), chain(FOUR), chain(FOUR), chain(FOUR)] },
  { film: 'settle', tasks: [settle(THREE, 1), settle(THREE, 2), settle(THREE, 2), settle(THREE, 3)] }, // prettier-ignore
  { film: 'gone', tasks: [hungry(THREE), hungry(THREE), hungry(FOUR), hungry(FOUR), hungry(FOUR)] },
  { film: 'settle', tasks: [settle(FOUR, 1), settle(FOUR, 1), settle(FOUR, 1, 0), settle(FOUR, 1, 0)] }, // prettier-ignore
  { film: 'fix', tasks: [fix(THREE, 1), fix(THREE, 1), fix(FOUR, 1), fix(FOUR, 1), fix(FOUR, 1)] },
  { film: 'eats', tasks: [settle(THREE, 1, 1, 2), settle(THREE, 1, 0, 3), settle(THREE, 2, 1, 2), settle(FOUR, 1, 1, 2)] }, // prettier-ignore
  { film: 'more', tasks: [more(THREE), more(THREE), more(FOUR), hungry(FOUR), more(FOUR)] },
  { film: 'settle', tasks: [settle(SHARED, 1), settle(SHARED, 1), settle(SHARED, 1, 0), settle(SHARED.slice(0, 2), 2)] }, // prettier-ignore
  { film: 'chain', tasks: [stranger(THREE), stranger(FOUR), stranger(FOUR), stranger(FOUR), stranger(FOUR)] }, // prettier-ignore
  { film: 'settle', tasks: [settle(EITHER, 1), settle(EITHER, 1, 0), settle(EITHER, 2), settle(EITHER, 1, 1, 3)] }, // prettier-ignore
  { film: 'fix', tasks: [fix(THREE, 2), fix(FOUR, 2), fix(FOUR, 2), fix(FOUR, 2)] },
  { film: 'gone', tasks: [hungry(FOUR), more(WEBS), hungry(WEBS), more(WEBS), hungry(WEBS)] },
  { film: 'settle', tasks: [settle(WEB, 1), more(WEBS), fix(FOUR, 2), settle(FOUR, 1, 0, 2), settle(WEB, 1, 0, 2)] }, // prettier-ignore
];
export const wildStages: readonly WildStage[] = STAGES.slice(0, TOTAL_STAGES).map(
  (stage, index) => ({ stage: index + 1, ...stage }),
);
export const wildStage = (id: string | null | undefined): WildStage | undefined =>
  wildStages.find(({ stage }) => `wild-${stage}` === id);

interface Living extends Place {
  /** The hunters: they are here already, and stay as many. */
  readonly fixed: Counts;
  readonly appetite: Appetite;
  readonly room: number;
  /** Who is here at the start. */
  readonly start: Counts;
}
export type WildTask =
  | (Living & { readonly kind: 'settle' })
  | (Living & { readonly kind: 'fix'; readonly changes: number })
  | (Place & {
      readonly kind: 'chain';
      /** The cards on the desk. */
      readonly cards: readonly KindId[];
      readonly stranger: KindId | null;
    })
  | (Place & {
      readonly kind: 'gone';
      readonly asks: 'hungry' | 'more';
      readonly lost: KindId;
      readonly answer: KindId;
      readonly cards: readonly KindId[];
      readonly start: Counts;
    });
export type LivingTask = Extract<WildTask, { kind: 'settle' | 'fix' }>;

/** Those whom nobody eats here. */
export const huntersOf = (kinds: readonly KindId[]): readonly KindId[] =>
  kinds.filter((kind) => !eatersHere(kind, kinds).length);

/** Who finds nothing to eat any more, right after a kind is gone. */
export const hungryWithout = (lost: KindId, kinds: readonly KindId[]): readonly KindId[] =>
  kinds.filter((kind) => {
    const foods = foodsHere(kind, kinds);
    return foods.length > 0 && foods.every((food) => food === lost);
  });
/** Of whom there will be more: those whom only the lost kind has eaten. */
export const moreWithout = (lost: KindId, kinds: readonly KindId[]): readonly KindId[] =>
  kinds.filter((kind) => {
    const eaters = eatersHere(kind, kinds);
    return eaters.length > 0 && eaters.every((eater) => eater === lost);
  });

/** All the questions with exactly one answer. */
export function questions(kinds: readonly KindId[], asks: 'hungry' | 'more') {
  return kinds.flatMap((lost) => {
    const [answer, ...others] = (asks === 'hungry' ? hungryWithout : moreWithout)(lost, kinds);
    return answer && !others.length ? [{ lost, answer }] : [];
  });
}

const one = (kinds: readonly KindId[], n: number): Counts =>
  Object.fromEntries(kinds.map((kind) => [kind, n]));

function deal(spec: TaskSpec, place: Place, random: Random): WildTask {
  const { land, kinds } = place;
  switch (spec.kind) {
    case 'settle': {
      const hunters = huntersOf(kinds);
      const fixed = one(hunters, spec.hunters);
      const appetite: Appetite = spec.eats ? one(hunters, spec.eats) : {};
      const room = total(fewest(kinds, fixed, appetite)) + spec.spare;
      return { kind: 'settle', land, kinds, fixed, appetite, room, start: fixed };
    }
    case 'fix': {
      const fixed = one(huntersOf(kinds), 1);
      const good = fewest(kinds, fixed);
      const free = kinds.filter((kind) => !fixed[kind]);
      const short = pick(random, free);
      const others = free.filter((kind) => kind !== short);
      const start = { ...good, [short]: good[short]! - 1 };
      // Two changes: somebody is too few, and somebody else takes up the room.
      if (spec.changes === 2) {
        const over = pick(random, others);
        start[over]! += 1;
      }
      const room = total(good);
      return { kind: 'fix', land, kinds, fixed, appetite: {}, room, start, changes: spec.changes };
    }
    case 'chain': {
      const extra = spec.stranger ? pick(random, STRANGERS[land]) : null;
      const cards = shuffle(random, extra ? [...kinds, extra] : kinds);
      // Never in the right order already.
      const right = cards.filter((kind) => kind !== extra).every((kind, n) => kind === kinds[n]);
      return { kind: 'chain', land, kinds, stranger: extra, cards: right ? [...cards].reverse() : cards }; // prettier-ignore
    }
    case 'gone': {
      const { lost, answer } = pick(random, questions(kinds, spec.asks));
      const cards = kinds.filter((kind) => kind !== lost);
      const start = fewest(kinds, one(huntersOf(kinds), 1));
      return { kind: 'gone', land, kinds, asks: spec.asks, lost, answer, cards, start };
    }
  }
}

const keyOf = ({ kinds }: Place) => kinds.join();
/** The places of one round. The same place comes back only when there is no other. */
export function openRound(stage: Pick<WildStage, 'tasks'>, random: Random): readonly WildTask[] {
  const seen = new Map<string, number>();
  let last: LandId | null = null;
  return stage.tasks.map((spec) => {
    const usable = spec.from.filter(
      ({ kinds }) => spec.kind !== 'gone' || questions(kinds, spec.asks).length,
    );
    const least = Math.min(...usable.map((place) => seen.get(keyOf(place)) ?? 0));
    const fresh = usable.filter((place) => (seen.get(keyOf(place)) ?? 0) === least);
    const elsewhere = fresh.filter(({ land }) => land !== last);
    const place = pick(random, elsewhere.length ? elsewhere : fresh);
    seen.set(keyOf(place), least + 1);
    last = place.land;
    return deal(spec, place, random);
  });
}

/** Do these work? */
export const works = ({ kinds, appetite }: LivingTask, counts: Counts): boolean =>
  runDay(kinds, counts, appetite).good;
export const plantOf = (kinds: readonly KindId[]): KindId => kinds.find(isPlant)!;
export const tiersOf = (kinds: readonly KindId[]): number =>
  1 + Math.max(...kinds.map((kind) => tierOf(kind, kinds)));
