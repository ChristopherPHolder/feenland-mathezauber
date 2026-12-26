import { pick, randomInt, type Random, shuffle } from '../../core/random';
import type { GoodId, MarketTurn } from './market-levels';
import { EURO } from './market-money';

/**
 * Clever shopping: what does one cost, which offer is the better one, and how to fill a list
 * from singles and packs for the least money. Whole euros only, so the thinking is about the
 * offers. Every "best" is the only best one, and buying more than needed is never cheaper.
 */

/** So many of a treat for one price, in cents. */
export interface Pack {
  readonly count: number;
  readonly price: number;
}

/** Small treats that come in packs. */
export const PACK_GOODS = ['apple', 'cookie', 'flower', 'cupcake', 'ribbon', 'ball'] as const;
export type PackGood = (typeof PACK_GOODS)[number];
export const isPackGood = (good: GoodId): good is PackGood =>
  (PACK_GOODS as readonly GoodId[]).includes(good);

export const pickPackGood = (random: Random, previous?: GoodId): PackGood =>
  pick(
    random,
    PACK_GOODS.filter((good) => good !== previous),
  );
const euros = (n: number) => n * EURO;
const pack = (count: number, one: number): Pack => ({ count, price: euros(count * one) });
const each = ({ count, price }: Pack) => price / count;

/** Level 17: a pack and its price. What does one cost? */
export function oneTurn(
  random: Random,
  index: number,
  big: boolean,
  previous?: GoodId,
): MarketTurn {
  const [count, one] = big
    ? [10, randomInt(random, 2, 6)]
    : index < 2
      ? [randomInt(random, 2, 3), randomInt(random, 2, 4)]
      : index < 4
        ? [randomInt(random, 3, 5), randomInt(random, 2, 4)]
        : [randomInt(random, 4, 6), randomInt(random, 3, 6)];
  return offerTurn('one', [pack(count, one)], 0, pickPackGood(random, previous));
}

/** Level 18: two or three offers for the same treat. Where does one get the most for the money? */
export function betterTurn(
  random: Random,
  index: number,
  big: boolean,
  previous?: GoodId,
): MarketTurn {
  const good = pickPackGood(random, previous);
  for (;;) {
    const offers = shuffle(random, offersFor(random, index, big));
    const [best, second] = [...offers].sort((a, b) => each(a) - each(b));
    // Twice a round the best offer has not the smallest price: "take the cheap one" is not enough.
    if ((big || index === 3) && offers.every(({ price }) => price >= best!.price)) continue;
    if (each(best!) < each(second!))
      return offerTurn('better', offers, offers.indexOf(best!), good);
  }
}
function offersFor(random: Random, index: number, big: boolean): Pack[] {
  const count = randomInt(random, 2, 5);
  if (!big && index === 0) {
    // The same number for two prices.
    const one = randomInt(random, 2, 4);
    return [pack(count, one), pack(count, one + randomInt(random, 1, 2))];
  }
  if (!big && index === 1) {
    // Another number for the same price.
    const price = euros(randomInt(random, 4, 9));
    return [
      { count, price },
      { count: count + randomInt(random, 1, 2), price },
    ];
  }
  const cheap = randomInt(random, 1, 3);
  const dear = cheap + randomInt(random, 1, 2);
  const more = count + randomInt(random, 1, 2);
  if (big || index === 5) {
    const [a, b, c] = shuffle(random, [2, 3, 4, 5, 6]);
    return [pack(a!, cheap), pack(b!, dear), pack(c!, dear + randomInt(random, 0, 1))];
  }
  // The big pack is the dear one first, so nobody learns "always take the big one".
  return index === 2 || (index > 3 && random() < 0.5)
    ? [pack(count, cheap), pack(more, dear)]
    : [pack(count, dear), pack(more, cheap)];
}

function offerTurn(
  step: 'one' | 'better',
  packs: readonly Pack[],
  best: number,
  good: PackGood,
): MarketTurn {
  return { good, price: packs[best]!.price, packs, best, purse: [], steps: [step], look: 'tag' };
}

/** Every way to take packs (as how many of each) that makes `need` or up to `spare` more. */
function ways(packs: readonly Pack[], need: number, spare: number) {
  const found: { taken: number[]; count: number; price: number }[] = [];
  const go = (at: number, taken: number[], count: number, price: number) => {
    if (at === packs.length) {
      if (count >= need) found.push({ taken, count, price });
      return;
    }
    const { count: size, price: cost } = packs[at]!;
    for (let n = 0; count + n * size <= need + spare; n++)
      go(at + 1, [...taken, n], count + n * size, price + n * cost);
  };
  go(0, [], 0, 0);
  return found;
}

/** Level 19: so many are needed. Fill the list from singles and packs for the least money. */
export function packsTurn(
  random: Random,
  index: number,
  big: boolean,
  previous?: GoodId,
): MarketTurn {
  const good = pickPackGood(random, previous);
  for (;;) {
    const one = randomInt(random, 2, 4);
    const small = randomInt(random, 2, 3);
    const large = small + 2;
    const need = big
      ? randomInt(random, 7, 9)
      : index < 2
        ? randomInt(random, small + 1, 5)
        : randomInt(random, 5, 8);
    // Once a round the pack is the dear way: whoever has a look at the price is not fooled.
    const trap = index === 2;
    const cut = trap ? -1 : randomInt(random, 1, one);
    const packs: Pack[] = [pack(1, one), { count: small, price: euros(small * one - cut) }];
    if (big || index > 2)
      packs.push({ count: large, price: euros(large * one - randomInt(random, 0, one + 1)) });
    const all = ways(packs, need, large);
    const [best, second] = all.sort((a, b) => a.price - b.price);
    if (!best || best.count !== need || second?.price === best.price) continue;
    const taken = best.taken.reduce((sum, n) => sum + n, 0);
    if (taken > 5 || (!trap && !best.taken.slice(1).some(Boolean))) continue;
    // The big ones ask for more than "biggest pack first, then singles".
    if ((big || index === 4) && best.taken[2]) continue;
    return { good, price: best.price, packs, need, purse: [], steps: ['packs'], look: 'tag' };
  }
}

export type OneResult = 'ok' | 'oneTotal' | 'oneCount' | 'oneOff';
/** The price of one: typing the whole price, or how many there are, get their own help. */
export function checkOne(turn: MarketTurn, typed: number): OneResult {
  const { count, price } = turn.packs![0]!;
  const cents = euros(typed);
  if (cents * count === price) return 'ok';
  return cents === price ? 'oneTotal' : typed === count ? 'oneCount' : 'oneOff';
}

export type BetterResult = 'ok' | 'betterPrice' | 'betterCount' | 'betterOne';
export function checkBetter(turn: MarketTurn, picked: number): BetterResult {
  if (picked === turn.best) return 'ok';
  const packs = turn.packs!;
  if (packs.every(({ count }) => count === packs[0]!.count)) return 'betterPrice';
  return packs.every(({ price }) => price === packs[0]!.price) ? 'betterCount' : 'betterOne';
}

/** How many are in the packs that were taken, and what they cost. */
export const takenOf = (turn: MarketTurn, taken: readonly number[]): Pack =>
  taken.reduce(
    (sum, at) => ({
      count: sum.count + turn.packs![at]!.count,
      price: sum.price + turn.packs![at]!.price,
    }),
    { count: 0, price: 0 },
  );
export type PacksResult = 'ok' | 'packsShort' | 'packsOver' | 'packsDear';
export function checkPacks(turn: MarketTurn, taken: readonly number[]): PacksResult {
  const { count, price } = takenOf(turn, taken);
  if (count < turn.need!) return 'packsShort';
  if (count > turn.need!) return 'packsOver';
  return price > turn.price ? 'packsDear' : 'ok';
}

/** How a pack stands: at most five beside each other. */
export function packRows(count: number): { readonly cols: number; readonly rows: number } {
  const cols = count <= 3 ? count : count === 4 ? 2 : count <= 6 ? 3 : count <= 8 ? 4 : 5;
  return { cols, rows: Math.ceil(count / cols) };
}
