import { stagesFrom } from '../../core/level-cards';
import type { MessageKey } from '../../core/messages';
import { pick, type Random, shuffle } from '../../core/random';
import { wildLevels } from './wild-cards';
import { type Appetite, type Counts, fewest, runDay, total } from './wild-day';
import {
  ALPS,
  BEES,
  EITHER,
  eatersHere,
  foodsHere,
  FOUR,
  type Gap,
  GAPS_3,
  GAPS_4,
  isBee,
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
  type Winter,
  WINTERS_4,
  WINTERS_5,
} from './wild-kinds';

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
  /**
   * The hunters are here, and no more plants grow than there are: how many fit in between? `slack`
   * plants more than the fewest need; every animal at the plants eats `bites` of them.
   */
  | {
      readonly kind: 'between';
      readonly from: readonly Place[];
      readonly hunters: number;
      readonly slack: number;
      readonly bites?: number;
    }
  /** Everybody lives well here, and then one more hunter comes. */
  | {
      readonly kind: 'guest';
      readonly from: readonly Place[];
      readonly spare: number;
      readonly eats?: number;
    }
  /** A chain in which one is missing. */
  | { readonly kind: 'gap'; readonly from: readonly Gap[] }
  /** Winter comes: who flies away, and who sleeps? */
  | { readonly kind: 'winter'; readonly from: readonly Winter[] }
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
export type FilmKind =
  | 'settle'
  | 'chain'
  | 'gone'
  | 'more'
  | 'fix'
  | 'eats'
  | 'gap'
  | 'between'
  | 'guest'
  | 'bees'
  | 'winter';
export interface WildStage {
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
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
const between = (
  from: readonly Place[],
  hunters: number,
  slack: number,
  bites?: number,
): TaskSpec => ({ kind: 'between', from, hunters, slack, ...(bites ? { bites } : {}) });
const guest = (from: readonly Place[], spare = 1, eats?: number): TaskSpec => ({
  kind: 'guest',
  from,
  spare,
  ...(eats ? { eats } : {}),
});
const gap = (from: readonly Gap[]): TaskSpec => ({ kind: 'gap', from });
const winter = (from: readonly Winter[]): TaskSpec => ({ kind: 'winter', from });
/** Three in a row, where a day is quickly understood. */
const SHORT = [...THREE.filter(({ land }) => land !== 'pond' && land !== 'ice'), ...ALPS];
const WEBS = [...EITHER, ...WEB, ...SHARED];

const RULES: readonly Omit<WildStage, 'group' | 'example'>[] = [
  { stage: 1, film: 'settle', tasks: [settle(TWO, 1), settle(TWO, 2), settle(THREE, 1, 2), settle(THREE, 1)] }, // prettier-ignore
  { stage: 2, film: 'chain', tasks: [chain(THREE), chain(THREE), chain(FOUR), chain(FOUR), chain(FOUR)] }, // prettier-ignore
  { stage: 3, film: 'settle', tasks: [settle(THREE, 1), settle(THREE, 2), settle(THREE, 2), settle(THREE, 3)] }, // prettier-ignore
  { stage: 4, film: 'gone', tasks: [hungry(THREE), hungry(FOUR), hungry(FOUR), hungry(FOUR), hungry(FOUR)] }, // prettier-ignore
  { stage: 5, film: 'settle', tasks: [settle(FOUR, 1), settle(FOUR, 1), settle(FOUR, 1, 0), settle(FOUR, 1, 0)] }, // prettier-ignore
  { stage: 6, film: 'fix', tasks: [fix(THREE, 1), fix(THREE, 1), fix(FOUR, 1), fix(FOUR, 1), fix(FOUR, 1)] }, // prettier-ignore
  { stage: 7, film: 'eats', tasks: [settle(THREE, 1, 1, 2), settle(THREE, 1, 0, 3), settle(THREE, 2, 1, 2), settle(FOUR, 1, 1, 2)] }, // prettier-ignore
  { stage: 8, film: 'more', tasks: [more(THREE), more(FOUR), more(FOUR), hungry(FOUR), more(FOUR)] }, // prettier-ignore
  { stage: 9, film: 'settle', tasks: [settle(SHARED, 1), settle(SHARED, 1), settle(SHARED, 1, 0), settle(SHARED.slice(0, 2), 2)] }, // prettier-ignore
  { stage: 10, film: 'chain', tasks: [stranger(THREE), stranger(FOUR), stranger(FOUR), stranger(FOUR), stranger(FOUR)] }, // prettier-ignore
  { stage: 11, film: 'settle', tasks: [settle(EITHER, 1), settle(EITHER, 1, 0), settle(EITHER, 2), settle(EITHER, 1, 1, 3)] }, // prettier-ignore
  { stage: 12, film: 'fix', tasks: [fix(THREE, 2), fix(FOUR, 2), fix(FOUR, 2), fix(FOUR, 2)] }, // prettier-ignore
  { stage: 13, film: 'gone', tasks: [hungry(FOUR), more(WEBS), hungry(WEBS), more(WEBS), hungry(WEBS)] }, // prettier-ignore
  { stage: 14, film: 'settle', tasks: [settle(WEB, 1), more(WEBS), fix(FOUR, 2), settle(FOUR, 1, 0, 2), settle(WEB, 1, 0, 2)] }, // prettier-ignore
  { stage: 15, film: 'gap', tasks: [gap(GAPS_3), gap(GAPS_3), gap(GAPS_4), gap(GAPS_4), gap(GAPS_4)] }, // prettier-ignore
  { stage: 16, film: 'between', tasks: [between(SHORT, 1, 1), between(SHORT, 2, 0), between(FOUR, 1, 0), between(SHORT, 2, 1, 2), between(FOUR, 2, 0)] }, // prettier-ignore
  { stage: 17, film: 'guest', tasks: [guest(SHORT), guest(FOUR), guest([SHARED[0]!, SHARED[2]!]), guest(SHORT, 1, 2), guest(WEB, 0)] }, // prettier-ignore
  { stage: 18, film: 'bees', tasks: [settle(BEES.slice(0, 2), 2), settle(BEES.slice(0, 2), 3), settle(BEES.slice(2), 1), settle(BEES.slice(2), 2, 0)] }, // prettier-ignore
  { stage: 19, film: 'winter', tasks: [winter(WINTERS_4), winter(WINTERS_4), winter(WINTERS_5), winter(WINTERS_4), winter(WINTERS_5)] }, // prettier-ignore
  { stage: 20, film: 'bees', tasks: [gap(GAPS_4), guest(WEB, 0), winter(WINTERS_5), between(FOUR, 1, 1, 2), settle(BEES.slice(2), 2, 0, 2)] }, // prettier-ignore
];
export const wildStages: readonly WildStage[] = stagesFrom<WildStage>(wildLevels, RULES);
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
  | (Living & {
      readonly kind: 'settle';
      /** between: the plants are counted, and the room does not matter. */
      readonly scarce?: true;
      /** guest: who lived here before one more hunter came. */
      readonly was?: Counts;
    })
  | (Living & { readonly kind: 'fix'; readonly changes: number })
  | (Place & {
      readonly kind: 'chain';
      /** The cards on the desk. */
      readonly cards: readonly KindId[];
      readonly stranger: KindId | null;
    })
  | (Place & {
      readonly kind: 'gap';
      readonly gap: KindId;
      readonly cards: readonly KindId[];
      readonly wrong: Gap['wrong'];
    })
  | (Winter & { readonly kind: 'winter'; readonly cards: readonly KindId[] })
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
  kinds.filter((kind) => !isBee(kind) && !eatersHere(kind, kinds).length);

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

/** So many of one kind fit on their step. */
export const MOST = 9;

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
    case 'between': {
      const hunters = one(huntersOf(kinds), spec.hunters);
      const plant = plantOf(kinds);
      const appetite: Appetite = spec.bites ? one(eatersHere(plant, kinds), spec.bites) : {};
      const grown = fewest(kinds, hunters, appetite)[plant]! + spec.slack;
      const fixed = { ...hunters, [plant]: grown };
      const room = total(fixed) + MOST * (kinds.length - 2);
      return { kind: 'settle', land, kinds, fixed, appetite, room, start: fixed, scarce: true };
    }
    case 'guest': {
      const hunters = huntersOf(kinds);
      const [first, other] = hunters as [KindId, KindId?];
      const appetite: Appetite = spec.eats ? one(hunters, spec.eats) : {};
      // Where two kinds hunt, the second one is new; where there is one, it is one more of them.
      const lived = other ? kinds.filter((kind) => kind !== other) : kinds;
      const was = fewest(lived, { [first]: 1 }, appetite);
      const fixed: Counts = other ? { [first]: 1, [other]: 1 } : { [first]: 2 };
      const room = total(fewest(kinds, fixed, appetite)) + spec.spare;
      return { kind: 'settle', land, kinds, fixed, appetite, room, start: { ...was, ...fixed }, was }; // prettier-ignore
    }
    case 'gap': {
      const { gap: missing, wrong } = place as Gap;
      const cards = shuffle(random, [missing, ...wrong.map(([kind]) => kind)]);
      return { kind: 'gap', land, kinds, gap: missing, cards, wrong };
    }
    case 'winter': {
      const { flies, sleeps } = place as Winter;
      return { kind: 'winter', land, kinds: shuffle(random, kinds), flies, sleeps, cards: shuffle(random, kinds) }; // prettier-ignore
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

const keyOf = (place: Place) => `${place.kinds.join()} ${'gap' in place ? String(place.gap) : ''}`;
/** Two gaps in the same chain are not the same task, but they do look alike. */
const nameOf = ({ kinds }: Place) => kinds.join();
/** The places of one round. The same place comes back only when there is no other. */
export function openRound(stage: Pick<WildStage, 'tasks'>, random: Random): readonly WildTask[] {
  const seen = new Map<string, number>();
  const chains = new Set<string>();
  let last: LandId | null = null;
  return stage.tasks.map((spec) => {
    const from: readonly Place[] = spec.from;
    const usable = from.filter(
      ({ kinds }) => spec.kind !== 'gone' || questions(kinds, spec.asks).length,
    );
    const least = Math.min(...usable.map((place) => seen.get(keyOf(place)) ?? 0));
    const fresh = usable.filter((place) => (seen.get(keyOf(place)) ?? 0) === least);
    const elsewhere = fresh.filter(({ land }) => land !== last);
    const others = elsewhere.filter((place) => !chains.has(nameOf(place)));
    const place = pick(random, others.length ? others : elsewhere.length ? elsewhere : fresh);
    chains.add(nameOf(place));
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
