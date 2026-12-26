import { pick, type Random, randomInt, shuffle } from '../../core/random';
import {
  buy,
  canBuy,
  covers,
  type Farm,
  fastest,
  GOODS,
  harvestLater,
  minus,
  nightsToWait,
  type Offer,
  type Pile,
  plus,
  shopping,
  type Shopping,
  sleep,
  stuck,
  total,
  type Ware,
} from './farm-rules';
import type { MatchStage, Mind, OrderStage, Span } from './farm-stages';

/** The child's farm always comes first, the fox's second. */
export const [MINE, FOX] = [0, 1] as const;

/** One truck to fill. */
export interface Task {
  /** The farm as it was when the truck came. */
  readonly farm: Farm;
  /** Everything that is asked for. */
  readonly order: Pile;
  /** The same, truck by truck. */
  readonly trucks: readonly Pile[];
  /** The fewest nights it takes. */
  readonly best: number;
  /** So many nights still count as well planned. */
  readonly goal: number;
}
/** One night more than the fastest: nobody has to find the very best plan. */
export const goalFor = (best: number): number => best + 1;

/** Nights when every animal is bought that can be, dearest first, and the truck waits. */
export function nightsOfBuying(
  farm: Farm,
  stall: readonly Offer[],
  order: Pile,
  most = 30,
): number {
  const dearest = [...stall].reverse();
  let one = farm;
  for (let night = 0; night < most; night++) {
    if (covers(one.goods, order)) return night;
    for (let next = true; next;) {
      const offer = dearest.find((some) => canBuy(one, some));
      next = !!offer;
      if (offer) one = buy(one, offer);
    }
    one = sleep(one);
  }
  return most;
}

/** What is new at the stall makes it faster. */
function paysOff({ stall, pays }: OrderStage, farm: Farm, order: Pile, best: number): boolean {
  const without = fastest(farm, stall.filter(({ ware }) => ware !== pays), order, best); // prettier-ignore
  return !without || without.nights > best;
}

const TRIES = 300;
const some = (random: Random, [from, to]: Span): number => (to ? randomInt(random, from, to) : 0);

/**
 * The nth truck of a round. It pays to buy something first, and it does not pay to buy for ever:
 * only then is there something to think about.
 */
export function nextTask(
  stage: OrderStage,
  n: number,
  before: Farm | null,
  random: Random = Math.random,
): Task {
  const { goods, herd, places } = stage;
  const [least, most] = stage.nights[n]!;
  const gap = least > 3 ? 2 : 1;
  let close: { task: Task; off: number } | null = null;
  for (let tries = 0; tries < TRIES; tries++) {
    const farm: Farm =
      stage.grows && before
        ? before
        : { goods: [goods[0] + randomInt(random, 0, 2), goods[1], goods[2]], herd, places };
    const trucks = Array.from({ length: stage.pair ? 2 : 1 }, (): Pile => [some(random, stage.asks[0]), some(random, stage.asks[1]), some(random, stage.asks[2])]); // prettier-ignore
    const order = trucks.reduce(plus);
    if (trucks.some((one) => !total(one))) continue;
    const best = fastest(farm, stage.stall, order, most + 1)?.nights;
    if (best === undefined || best < 2) continue;
    const task = { farm, order, trucks, best, goal: goalFor(best) };
    const waits = nightsToWait(farm, order) - best;
    const buys = nightsOfBuying(farm, stage.stall, order) - best;
    const off =
      Math.max(0, least - best, best - most) * 4 +
      Math.max(0, gap - waits) * 2 +
      (buys > 0 || stage.easy ? 0 : 1) +
      (stage.pays && !paysOff(stage, farm, order, best) ? 2 : 0);
    if (!off) return task;
    if (!close || off < close.off) close = { task, off };
  }
  return close!.task;
}

// ---- Day by day with the fox -------------------------------------------------------------------------

export interface Match {
  readonly farms: readonly [Farm, Farm];
  /** The animals at the stall today. Whoever takes one leaves a gap until tomorrow. */
  readonly stall: readonly (Offer | null)[];
  /** What the waiting trucks ask for; null: gone, the next one comes tomorrow. */
  readonly trucks: readonly (Pile | null)[];
  readonly won: readonly [number, number];
  readonly day: number;
}
export const STALL = 3;

/** One of every kind first, then any. */
function restock(stage: MatchStage, stall: readonly (Offer | null)[], random: Random) {
  const missing = shuffle(
    random,
    stage.stall.filter(({ ware }) => !stall.some((one) => one?.ware === ware)),
  );
  // Nobody has wanted anything: something else comes instead, or the stall would never change.
  const old = missing.length && stall.every(Boolean) ? randomInt(random, 0, stall.length - 1) : -1;
  return stall.map((one, n) =>
    one && n !== old ? one : (missing.shift() ?? pick(random, stage.stall)),
  );
}
/** Later trucks ask for more, because the farms have grown. */
function askFor(stage: MatchStage, day: number, random: Random): Pile {
  const gives = GOODS.map((_, k) =>
    stage.stall.some(({ ware }) => ware !== 'fence' && harvestLater([ware])[k]! > 0),
  );
  const size = 5 + Math.min(9, day) + randomInt(random, 0, 2);
  // Milk and wool are dearer than eggs: a truck asks for one or two kinds.
  const kinds = shuffle(
    random,
    [0, 1, 2].filter((k) => gives[k]),
  ).slice(0, randomInt(random, 1, 2));
  const share = size / kinds.length;
  return [0, 1, 2].map((k) =>
    kinds.includes(k) ? Math.max(2, Math.round(share / (k ? k + 1 : 0.9))) : 0,
  ) as unknown as Pile;
}
export function openMatch(stage: MatchStage, random: Random = Math.random): Match {
  const farm: Farm = { goods: stage.goods, herd: stage.herd, places: stage.places };
  return {
    farms: [farm, farm],
    stall: restock(
      stage,
      Array.from({ length: STALL }, () => null),
      random,
    ),
    trucks: Array.from({ length: stage.trucks }, () => askFor(stage, 1, random)),
    won: [0, 0],
    day: 1,
  };
}
const withFarm = (match: Match, who: 0 | 1, farm: Farm): Match => ({
  ...match,
  farms: who === MINE ? [farm, match.farms[1]] : [match.farms[0], farm],
});
export function take(match: Match, who: 0 | 1, slot: number): Match {
  const offer = match.stall[slot];
  const farm = match.farms[who];
  if (!offer || !canBuy(farm, offer)) return match;
  return {
    ...withFarm(match, who, buy(farm, offer)),
    stall: match.stall.map((one, n) => (n === slot ? null : one)),
  };
}
export const canLoad = (match: Match, who: 0 | 1, truck: number): boolean =>
  !!match.trucks[truck] && covers(match.farms[who].goods, match.trucks[truck]);
export function load(match: Match, who: 0 | 1, truck: number): Match {
  if (!canLoad(match, who, truck)) return match;
  const farm = match.farms[who];
  const [mine, fox] = match.won;
  return {
    ...withFarm(match, who, { ...farm, goods: minus(farm.goods, match.trucks[truck]!) }),
    trucks: match.trucks.map((one, n) => (n === truck ? null : one)),
    won: who === MINE ? [mine + 1, fox] : [mine, fox + 1],
  };
}
/** Night for both farms: the animals give, the stall is full again, and new trucks come. */
export function dawn(stage: MatchStage, match: Match, random: Random = Math.random): Match {
  const day = match.day + 1;
  // A truck that neither of the two can ever fill drives on, so that nobody waits for ever.
  const lost = (order: Pile) => match.farms.every((farm) => stuck(farm, stage.stall, order));
  return {
    ...match,
    farms: [sleep(match.farms[0]), sleep(match.farms[1])],
    stall: restock(stage, match.stall, random),
    trucks: match.trucks.map((one) => (one && !lost(one) ? one : askFor(stage, day, random))),
    day,
  };
}

/** One thing somebody does on a day. */
export type Deed =
  | { readonly what: 'take'; readonly slot: number }
  | { readonly what: 'load'; readonly truck: number };
export const act = (match: Match, who: 0 | 1, deed: Deed): Match =>
  deed.what === 'take' ? take(match, who, deed.slot) : load(match, who, deed.truck);

/** What one more egg every morning is worth, in nights: a bigger farm fills the later trucks. */
const GROWTH = 0.7;
/** And more room, when the yard is almost full. */
const ROOM = 1;

/** Everything the fox does today, one after the other. */
export function think(
  match: Match,
  who: 0 | 1,
  mind: Mind,
  random: Random = Math.random,
): readonly Deed[] {
  const deeds: Deed[] = [];
  let now = match;
  const go = (deed: Deed) => {
    deeds.push(deed);
    now = act(now, who, deed);
  };
  const trucks = () => now.trucks.flatMap((order, truck) => (order ? [{ order, truck }] : []));
  // A full truck is a full truck, and the cheapest one leaves most for the next.
  for (;;) {
    const ready = trucks().filter(({ truck }) => canLoad(now, who, truck));
    if (!ready.length) break;
    ready.sort((a, b) => total(a.order) - total(b.order));
    go({ what: 'load', truck: ready[0]!.truck });
  }
  const offers = () => now.stall.flatMap((offer, slot) => (offer && canBuy(now.farms[who], offer) ? [{ offer, slot }] : [])); // prettier-ignore
  if (random() >= mind.plans) {
    // Without a plan: sometimes nothing, sometimes whatever it likes.
    while (offers().length && random() < 0.4)
      go({ what: 'take', slot: pick(random, offers()).slot });
    return deeds;
  }
  const farm = now.farms[who];
  const stall = now.stall.flatMap((offer) => offer ?? []);
  const tight = farm.places - farm.herd.length < 2;
  const worth = (one: Farm) =>
    Math.min(...trucks().map(({ order }) => fastest(one, stall, order, 8)?.nights ?? 9), 9) -
    total(harvestLater(one.herd)) * GROWTH -
    (tight && one.places > farm.places ? ROOM : 0);
  let best: { buys: readonly Offer[]; value: number } = { buys: [], value: worth(farm) };
  for (const { farm: next, buys } of shoppingOnce(farm, stall)) {
    const value = worth(next);
    if (value < best.value) best = { buys, value };
  }
  for (const { ware } of best.buys)
    go({ what: 'take', slot: now.stall.findIndex((offer) => offer?.ware === ware) });
  return deeds;
}
/** Like `shopping`, but everything at the stall is there only once. */
const shoppingOnce = (farm: Farm, stall: readonly Offer[]): readonly Shopping[] => {
  const count = (offers: readonly Offer[], ware: Ware) => offers.filter((one) => one.ware === ware).length; // prettier-ignore
  return shopping(farm, stall).filter(({ buys }) =>
    stall.every(({ ware }) => count(buys, ware) <= count(stall, ware)),
  );
};

// ---- Help ---------------------------------------------------------------------------------------------

/** What lies in the crates on the next mornings when nothing more is bought. */
export function forecast(farm: Farm, mornings: number): readonly Pile[] {
  const days: Pile[] = [];
  for (let one = farm; days.length < mornings; days.push(one.goods)) one = sleep(one);
  return days;
}

// ---- Stars, points and time ----------------------------------------------------------------------

export const TRUCK_POINTS = 40;
export const CLEAN_POINTS = 20;
/** Nobody can do it in fewer nights. */
export const BEST_POINTS = 15;
export const SUN_POINTS = 15;
export const WIN_POINTS = 50;

/** Three stars when every truck left within its goal. */
export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const good = clean.filter(Boolean).length;
  if (good === clean.length) return 3;
  return good * 2 >= clean.length ? 2 : 1;
}
/** Against the fox: three for winning, two when only a truck was missing. */
export const matchStars = (mine: number, theirs: number): 1 | 2 | 3 =>
  mine > theirs ? 3 : theirs - mine === 1 ? 2 : 1;

export type FarmPace = 'off' | 'relaxed' | 'normal' | 'fast';
/** Seconds of sun: something to look around, and so much for every day. */
export const FARM_PACES = [
  { id: 'off', label: 'paceOff', look: 0, day: 0 },
  { id: 'relaxed', label: 'paceRelaxed', look: 25, day: 14 },
  { id: 'normal', label: 'paceNormal', look: 15, day: 9 },
  { id: 'fast', label: 'paceFast', look: 8, day: 6 },
] as const satisfies readonly { id: FarmPace; label: string; look: number; day: number }[];
export const parseFarmPace = (value: unknown): FarmPace =>
  FARM_PACES.find(({ id }) => id === value)?.id ?? 'off';
export function sunSeconds(pace: FarmPace, days: number): number {
  const { look, day } = FARM_PACES.find(({ id }) => id === pace)!;
  return look + day * days;
}
