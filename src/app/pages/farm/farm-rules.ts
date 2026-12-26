/** What animals give, and what everything here is paid with. */
export const GOODS = ['egg', 'milk', 'wool'] as const;
export type Good = (typeof GOODS)[number];
/** So much of each good, in the order of `GOODS`. */
export type Pile = readonly [egg: number, milk: number, wool: number];

export const BEASTS = ['hen', 'goose', 'cow', 'sheep', 'chick', 'pullet'] as const;
export type Beast = (typeof BEASTS)[number];
/** What the stall sells: animals, and a piece of fence for more room in the yard. */
export type Ware = Exclude<Beast, 'pullet'> | 'fence';
/** What an animal gives every night. A goose does the work of two hens in one place. */
export const GIVES: Readonly<Record<Beast, Pile>> = {
  hen: [1, 0, 0],
  goose: [2, 0, 0],
  cow: [0, 1, 0],
  sheep: [0, 0, 1],
  chick: [0, 0, 0],
  pullet: [0, 0, 0],
};
/** A chick is a hen after two nights. */
export const GROWS: Partial<Readonly<Record<Beast, Beast>>> = { chick: 'pullet', pullet: 'hen' };
export const grownUp = (beast: Beast): Beast => {
  const next = GROWS[beast];
  return next ? grownUp(next) : beast;
};

export interface Farm {
  readonly goods: Pile;
  /** The animals, in the order they came: each keeps its place in the yard. */
  readonly herd: readonly Beast[];
  /** So many fit into the yard. */
  readonly places: number;
}
/** Something at the stall, and what it costs. */
export interface Offer {
  readonly ware: Ware;
  readonly price: Pile;
  /** An animal like this is given back for it, and the new one takes its place. */
  readonly swaps?: Beast;
}
/** One piece of fence makes room for so many more, and a yard never gets bigger than this. */
export const FENCE_PLACES = 2;
export const MOST_PLACES = 8;

export const EMPTY: Pile = [0, 0, 0];
const each = (a: Pile, b: Pile, how: (x: number, y: number) => number): Pile => [
  how(a[0], b[0]),
  how(a[1], b[1]),
  how(a[2], b[2]),
];
export const plus = (a: Pile, b: Pile): Pile => each(a, b, (x, y) => x + y);
export const minus = (a: Pile, b: Pile): Pile => each(a, b, (x, y) => x - y);
export const covers = (have: Pile, need: Pile): boolean => have.every((n, k) => n >= need[k]!);
export const total = (pile: Pile): number => pile[0] + pile[1] + pile[2];

/** What the whole herd gives in one night. */
export const harvest = (herd: readonly Beast[]): Pile =>
  herd.reduce<Pile>((sum, beast) => plus(sum, GIVES[beast]), EMPTY);
/** What it gives every night once all the little ones are big. */
export const harvestLater = (herd: readonly Beast[]): Pile => harvest(herd.map(grownUp));
export const hasRoom = ({ herd, places }: Farm): boolean => herd.length < places;
/** There is a place for it: in the yard, for the fence, or that of the animal it is swapped for. */
export const fits = (farm: Farm, { ware, swaps }: Offer): boolean =>
  ware === 'fence' ? farm.places < MOST_PLACES : swaps ? farm.herd.includes(swaps) : hasRoom(farm);
export const canBuy = (farm: Farm, offer: Offer): boolean =>
  fits(farm, offer) && covers(farm.goods, offer.price);
export function buy(farm: Farm, { ware, price, swaps }: Offer): Farm {
  const goods = minus(farm.goods, price);
  if (ware === 'fence') return { ...farm, goods, places: farm.places + FENCE_PLACES };
  if (!swaps) return { ...farm, goods, herd: [...farm.herd, ware] };
  const place = farm.herd.lastIndexOf(swaps);
  return { ...farm, goods, herd: farm.herd.map((one, n) => (n === place ? ware : one)) };
}
/** The next morning: everybody has given something, and the little ones have grown. */
export const sleep = (farm: Farm): Farm => ({
  ...farm,
  goods: plus(farm.goods, harvest(farm.herd)),
  herd: farm.herd.map((beast) => GROWS[beast] ?? beast),
});

// ---- Looking ahead -------------------------------------------------------------------------------

/** Two farms that can do the same from now on. More than everything there is to pay for is only enough. */
const keyOf = ({ goods, herd, places }: Farm, order: Pile, dearest: Pile, room: number): string =>
  `${goods.map((n, k) => Math.min(n, order[k]! + (room - herd.length) * dearest[k]!)).join()}|${places}|${BEASTS.map((beast) => herd.filter((one) => one === beast).length).join()}`;

/** A farm after today's shopping, and what was bought for it. */
export interface Shopping {
  readonly farm: Farm;
  readonly buys: readonly Offer[];
}
/** First comes the fence that makes room, and last what an animal is given back for. */
const rank = ({ ware, swaps }: Offer): number => (ware === 'fence' ? 0 : swaps ? 2 : 1);
/** Every farm that can be had today by buying: nothing, one thing, or several. */
export function shopping(farm: Farm, stall: readonly Offer[]): readonly Shopping[] {
  const all: Shopping[] = [];
  const offers = [...stall].sort((a, b) => rank(a) - rank(b));
  const go = (one: Shopping, from: number) => {
    all.push(one);
    offers.slice(from).forEach((offer, k) => {
      if (canBuy(one.farm, offer))
        go({ farm: buy(one.farm, offer), buys: [...one.buys, offer] }, from + k);
    });
  };
  go({ farm, buys: [] }, 0);
  return all;
}

/** Nights until the order is there when nothing more is bought; Infinity if it never will be. */
export function nightsToWait(farm: Farm, order: Pile): number {
  if (covers(farm.goods, order)) return 0;
  if (farm.herd.some((beast) => GROWS[beast])) return 1 + nightsToWait(sleep(farm), order);
  const gain = harvest(farm.herd);
  return Math.max(
    ...order.map((need, k) =>
      need <= farm.goods[k]!
        ? 0
        : gain[k]
          ? Math.ceil((need - farm.goods[k]!) / gain[k]!)
          : Infinity,
    ),
  );
}

/**
 * True when a farm can never fill this truck: it lacks an animal, and has no room or no way to pay
 * for it. Then only starting again helps.
 */
export function stuck(farm: Farm, stall: readonly Offer[], order: Pile): boolean {
  let gain = harvestLater(farm.herd);
  let { places } = farm;
  let count = farm.herd.length;
  const fence = stall.find(({ ware }) => ware === 'fence');
  // Everything that is not there yet and does not come by itself needs one animal more.
  const need = (pile: Pile, deep = 0): boolean =>
    pile.every((wanted, k) => {
      if (wanted <= farm.goods[k]! || gain[k]) return true;
      const offer = stall.find(
        ({ ware, swaps }) => ware !== 'fence' && !swaps && harvestLater([ware])[k],
      );
      if (!offer || offer.ware === 'fence' || deep > 3 || !need(offer.price, deep + 1))
        return false;
      if (count >= places) {
        if (!fence || places >= MOST_PLACES || !need(fence.price, deep + 1)) return false;
        places += FENCE_PLACES;
      }
      count++;
      gain = plus(gain, harvestLater([offer.ware]));
      return true;
    });
  return !need(order);
}

export interface Plan {
  /** The fewest nights until the order is there. */
  readonly nights: number;
  /** The farm after today's shopping, in a plan that is as fast as that. */
  readonly today: Farm;
  /** And what was bought for it. */
  readonly buys: readonly Offer[];
}
/** The fastest way to an order. Waits at most `most` nights for an answer. */
export function fastest(farm: Farm, stall: readonly Offer[], order: Pile, most = 14): Plan | null {
  if (covers(farm.goods, order)) return { nights: 0, today: farm, buys: [] };
  const dearest = stall.reduce<Pile>((all, { price }) => each(all, price, Math.max), EMPTY);
  // As many things as could ever be bought: a full yard, its fences, and every animal swapped once.
  const room =
    (stall.some(({ ware }) => ware === 'fence') ? MOST_PLACES + 2 : farm.places) +
    (stall.some(({ swaps }) => swaps) ? farm.places : 0);
  let days: { readonly farm: Farm; readonly first: Shopping | null }[] = [{ farm, first: null }];
  const seen = new Set([keyOf(farm, order, dearest, room)]);
  let best: Plan | null = null;
  for (let night = 0; night < most && (!best || night < best.nights); night++) {
    const next: typeof days = [];
    for (const day of days) {
      for (const bought of shopping(day.farm, stall)) {
        const first = day.first ?? bought;
        const wait = night + nightsToWait(bought.farm, order);
        if (wait < (best?.nights ?? most + 1))
          best = { nights: wait, today: first.farm, buys: first.buys };
        const morning = sleep(bought.farm);
        const key = keyOf(morning, order, dearest, room);
        if (seen.has(key)) continue;
        seen.add(key);
        next.push({ farm: morning, first });
      }
    }
    days = next;
  }
  return best;
}
