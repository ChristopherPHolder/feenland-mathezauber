/** What animals give, and what everything here is paid with. */
export const GOODS = ['egg', 'milk', 'wool'] as const;
export type Good = (typeof GOODS)[number];
/** So much of each good, in the order of `GOODS`. */
export type Pile = readonly [egg: number, milk: number, wool: number];

export const BEASTS = ['hen', 'goose', 'cow', 'sheep'] as const;
export type Beast = (typeof BEASTS)[number];
/** What an animal gives every night. A goose does the work of two hens in one place. */
export const GIVES: Readonly<Record<Beast, Pile>> = {
  hen: [1, 0, 0],
  goose: [2, 0, 0],
  cow: [0, 1, 0],
  sheep: [0, 0, 1],
};

export interface Farm {
  readonly goods: Pile;
  /** The animals, in the order they came: each keeps its place in the yard. */
  readonly herd: readonly Beast[];
  /** So many fit into the yard. */
  readonly places: number;
}
/** An animal at the stall, and what it costs. */
export interface Offer {
  readonly beast: Beast;
  readonly price: Pile;
}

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
export const hasRoom = ({ herd, places }: Farm): boolean => herd.length < places;
export const canBuy = (farm: Farm, { price }: Offer): boolean =>
  hasRoom(farm) && covers(farm.goods, price);
export const buy = (farm: Farm, { beast, price }: Offer): Farm => ({
  ...farm,
  goods: minus(farm.goods, price),
  herd: [...farm.herd, beast],
});
/** The next morning. */
export const sleep = (farm: Farm): Farm => ({
  ...farm,
  goods: plus(farm.goods, harvest(farm.herd)),
});

// ---- Looking ahead -------------------------------------------------------------------------------

/** Two farms that can do the same from now on. More than everything there is to pay for is only enough. */
const keyOf = ({ goods, herd, places }: Farm, order: Pile, dearest: Pile): string =>
  `${goods.map((n, k) => Math.min(n, order[k]! + (places - herd.length) * dearest[k]!)).join()}|${BEASTS.map((beast) => herd.filter((one) => one === beast).length).join()}`;

/** Every farm that can be had today by buying: nothing, one animal, or several. */
export function shopping(farm: Farm, stall: readonly Offer[]): readonly Farm[] {
  const all: Farm[] = [];
  const go = (one: Farm, from: number) => {
    all.push(one);
    for (let k = from; k < stall.length; k++)
      if (canBuy(one, stall[k]!)) go(buy(one, stall[k]!), k);
  };
  go(farm, 0);
  return all;
}

/** Nights until the order is there when nothing more is bought; Infinity if it never will be. */
export function nightsToWait({ goods, herd }: Farm, order: Pile): number {
  const gain = harvest(herd);
  return Math.max(
    0,
    ...order.map((need, k) =>
      need <= goods[k]! ? 0 : gain[k] ? Math.ceil((need - goods[k]!) / gain[k]!) : Infinity,
    ),
  );
}

/**
 * True when a farm can never fill this truck: it lacks an animal, and has no room or no way to pay
 * for it. Then only starting again helps.
 */
export function stuck(farm: Farm, stall: readonly Offer[], order: Pile): boolean {
  let gain = harvest(farm.herd);
  let room = farm.places - farm.herd.length;
  // Everything that is not there yet and does not come by itself needs one animal more.
  const need = (pile: Pile, deep = 0): boolean =>
    pile.every((count, k) => {
      if (count <= farm.goods[k]! || gain[k]) return true;
      const offer = stall.find(({ beast }) => GIVES[beast][k]);
      if (!offer || deep > 3 || !need(offer.price, deep + 1) || room < 1) return false;
      room--;
      gain = plus(gain, GIVES[offer.beast]);
      return true;
    });
  return !need(order);
}

export interface Plan {
  /** The fewest nights until the order is there. */
  readonly nights: number;
  /** The farm after today's shopping, in a plan that is as fast as that. */
  readonly today: Farm;
}
/** The fastest way to an order. Waits at most `most` nights for an answer. */
export function fastest(farm: Farm, stall: readonly Offer[], order: Pile, most = 14): Plan | null {
  if (covers(farm.goods, order)) return { nights: 0, today: farm };
  const dearest = stall.reduce<Pile>((all, { price }) => each(all, price, Math.max), EMPTY);
  let days: { readonly farm: Farm; readonly today: Farm | null }[] = [{ farm, today: null }];
  const seen = new Set([keyOf(farm, order, dearest)]);
  let best: Plan | null = null;
  for (let night = 0; night < most && (!best || night < best.nights); night++) {
    const next: typeof days = [];
    for (const day of days) {
      for (const bought of shopping(day.farm, stall)) {
        const today = day.today ?? bought;
        const wait = night + nightsToWait(bought, order);
        if (wait < (best?.nights ?? most + 1)) best = { nights: wait, today };
        const morning = sleep(bought);
        const key = keyOf(morning, order, dearest);
        if (seen.has(key)) continue;
        seen.add(key);
        next.push({ farm: morning, today });
      }
    }
    days = next;
  }
  return best;
}
