import { FLOWERS, foodsHere, isBee, isPlant, type KindId, tierOf } from './wild-kinds';

/** How many of every kind there are. */
export type Counts = Readonly<Partial<Record<KindId, number>>>;
/** How many bites somebody needs in a day; one if it is not in here. */
export type Appetite = Readonly<Partial<Record<KindId, number>>>;

/** One bite: who, the how-manieth of its kind, and which one of the food. */
export interface Bite {
  readonly eater: number;
  readonly food: KindId;
  readonly prey: number;
}
/** One kind has its meal. */
export interface Meal {
  readonly eater: KindId;
  readonly bites: readonly Bite[];
  /** These found nothing, or not enough. */
  readonly hungry: readonly number[];
  /** Of these kinds none is left now. */
  readonly empty: readonly KindId[];
  /** Bees: they eat nobody up. These flowers had no visit. */
  readonly alone?: readonly number[];
}
export interface Day {
  readonly meals: readonly Meal[];
  /** Nobody is hungry, and some of every kind are left. */
  readonly good: boolean;
}

export const many = (counts: Counts, kind: KindId): number => counts[kind] ?? 0;
export const total = (counts: Counts): number =>
  Object.values(counts).reduce((sum, n) => sum + n, 0);

/** The order in which they eat: from the plants up, and first whoever is choosy. */
export const eatingOrder = (kinds: readonly KindId[]): readonly KindId[] =>
  kinds
    .filter((kind) => !isPlant(kind) && !isBee(kind))
    .map((kind) => ({ kind, tier: tierOf(kind, kinds), foods: foodsHere(kind, kinds).length }))
    .sort((one, other) => one.tier - other.tier || one.foods - other.foods)
    .map(({ kind }) => kind);

/** So many bees it takes for these flowers. */
export const beesFor = (flowers: number): number => Math.max(1, Math.ceil(flowers / FLOWERS));
/** First of all the bees fly from flower to flower, each of them to its own. */
function visits(kinds: readonly KindId[], counts: Counts): Meal {
  const eater = kinds.find(isBee)!;
  const food = kinds.find(isPlant)!;
  const flowers = Array.from({ length: many(counts, food) }, (_, prey) => prey);
  const reached = many(counts, eater) * FLOWERS;
  return {
    eater,
    bites: flowers
      .slice(0, reached)
      .map((prey) => ({ eater: Math.floor(prey / FLOWERS), food, prey })),
    hungry: [],
    empty: [],
    alone: flowers.slice(reached),
  };
}

/**
 * One day: everybody eats, one kind after the other. Where there is a choice, they take what there is
 * most of. The day ends at the first meal at which something goes wrong.
 */
export function runDay(kinds: readonly KindId[], counts: Counts, appetite: Appetite = {}): Day {
  const left = new Map(kinds.map((kind) => [kind, many(counts, kind)]));
  const meals: Meal[] = [];
  if (kinds.some(isBee)) {
    const meal = visits(kinds, counts);
    meals.push(meal);
    if (meal.alone?.length) return { meals, good: false };
  }
  for (const eater of eatingOrder(kinds)) {
    const foods = foodsHere(eater, kinds);
    const bites: Bite[] = [];
    const hungry: number[] = [];
    for (let n = 0; n < many(counts, eater); n++)
      for (let bite = 0; bite < (appetite[eater] ?? 1); bite++) {
        const food = [...foods].sort((one, other) => left.get(other)! - left.get(one)!)[0]!;
        const here = left.get(food)!;
        if (!here) {
          hungry.push(n);
          break;
        }
        bites.push({ eater: n, food, prey: here - 1 });
        left.set(food, here - 1);
      }
    const empty = foods.filter((food) => !left.get(food));
    meals.push({ eater, bites, hungry, empty });
    if (hungry.length || empty.length) return { meals, good: false };
  }
  return { meals, good: kinds.every((kind) => many(counts, kind) > 0) };
}

/** The fewest that work, when so many hunters are to live here. */
export function fewest(kinds: readonly KindId[], hunters: Counts, appetite: Appetite = {}): Counts {
  const counts: Partial<Record<KindId, number>> = { ...hunters };
  const eaten = new Map<KindId, number>();
  // From the hunters down to the plants: everybody who is eaten, and one of every kind that stays.
  for (const eater of [...eatingOrder(kinds)].reverse()) {
    counts[eater] ??= (eaten.get(eater) ?? 0) + 1;
    const foods = foodsHere(eater, kinds);
    for (let bite = 0; bite < counts[eater] * (appetite[eater] ?? 1); bite++) {
      const food = [...foods].sort((a, b) => (eaten.get(a) ?? 0) - (eaten.get(b) ?? 0))[0]!;
      eaten.set(food, (eaten.get(food) ?? 0) + 1);
    }
  }
  for (const kind of kinds)
    counts[kind] ??= isBee(kind)
      ? beesFor(counts[kinds.find(isPlant)!]!)
      : (eaten.get(kind) ?? 0) + 1;
  return counts;
}
