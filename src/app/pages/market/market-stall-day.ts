import { Customer, CUSTOMERS, GoodId, GOODS, MarketPace, MARKET_PACES } from './market-levels';
import { type Random } from '../../core/random';
import {
  canPayExactly,
  Denomination,
  EURO,
  fewestCoins,
  fewestFromPurse,
  total,
} from './market-money';

/**
 * Shop Day: the hero runs their own stall. Forest animals come one at a time with a picture order;
 * the child puts the goods on the counter, rings up the total, gives change from the till,
 * and at closing time counts the day's takings.
 *
 * Everything here is pure: the day's prices, the orders, the checks and the tips. The stall
 * component only draws what it says.
 */

/** Customers in one shop day. */
export const STALL_CUSTOMERS = 6;

/** One line of a picture order: a good and how many the customer wants. */
export interface StallLine {
  readonly good: GoodId;
  readonly count: number;
}

export interface StallOrder {
  readonly customer: Customer;
  readonly lines: readonly StallLine[];
  /** What the order costs, in cents. */
  readonly total: number;
  /** The note the customer pays with: always more than the total, so change is due. */
  readonly note: Denomination;
}

export interface StallDay {
  /** Today's price tag on each good, whole euros in cents. */
  readonly prices: Readonly<Record<GoodId, number>>;
  readonly orders: readonly StallOrder[];
}

/** The hero's till drawer: enough of every coin and note to give any change under 20 €. */
export const STALL_TILL: readonly Denomination[] = [1000, 500, 200, 200, 100, 100, 100];

/**
 * How each customer's order is shaped: counts per line. The day starts with one thing and
 * grows to three, and later customers want two of something.
 */
const SHAPES: readonly (readonly number[])[] = [[1], [1, 1], [2], [1, 1], [1, 1, 1], [2, 1]];
/** The dearest an order may be, so the takings stay countable at the end of the day. */
const ORDER_CAP = 15 * EURO;
/** Goods a customer takes two or three of cost at most this much each. */
const SMALL_PRICE = 5 * EURO;

const int = (random: Random, min: number, max: number) =>
  min + Math.floor(random() * (max - min + 1));
const pick = <T>(random: Random, items: readonly T[]): T => items[int(random, 0, items.length - 1)];

/** Today's prices: the cheap end of each good's range, give or take a euro. */
export function stallPrices(random: Random): Record<GoodId, number> {
  return Object.fromEntries(
    GOODS.map((good) => [good.id, Math.min(good.to, good.from + int(random, 0, 1)) * EURO]),
  ) as Record<GoodId, number>;
}

export function orderTotal(
  lines: readonly StallLine[],
  prices: Readonly<Record<GoodId, number>>,
): number {
  return lines.reduce((sum, line) => sum + prices[line.good] * line.count, 0);
}

/** The smallest note that is more than the total, so there is always change to give. */
export function noteFor(amount: number): Denomination {
  return amount < 500 ? 500 : amount < 1000 ? 1000 : 2000;
}

/** The order's goods one by one, in the order's order: two apples are two apples. */
export function orderUnits(order: Pick<StallOrder, 'lines'>): GoodId[] {
  return order.lines.flatMap((line) => Array.from({ length: line.count }, () => line.good));
}

function makeOrder(
  random: Random,
  shape: readonly number[],
  prices: Readonly<Record<GoodId, number>>,
  customer: Customer,
): StallOrder {
  const units = shape.reduce((sum, count) => sum + count, 0);
  const cap = units === 1 ? 12 * EURO : ORDER_CAP;
  for (let attempt = 0; ; attempt++) {
    const lines: StallLine[] = [];
    for (const count of shape) {
      const fits = GOODS.filter(
        (good) =>
          !lines.some((line) => line.good === good.id) &&
          (units === 1 || prices[good.id] <= SMALL_PRICE),
      );
      lines.push({ good: pick(random, fits).id, count });
    }
    const amount = orderTotal(lines, prices);
    // A tiny day of retries always finds one; the cheapest goods are a safe last resort.
    if ((amount >= 2 * EURO && amount <= cap) || attempt > 50)
      return { customer, lines, total: amount, note: noteFor(amount) };
  }
}

/** A whole shop day: today's prices and the customers' orders, never the same animal twice in a row. */
export function stallDay(random: Random): StallDay {
  const prices = stallPrices(random);
  let previous: Customer | undefined;
  const orders = SHAPES.slice(0, STALL_CUSTOMERS).map((shape) => {
    const customer = pick(
      random,
      CUSTOMERS.filter((kind) => kind !== previous),
    );
    previous = customer;
    return makeOrder(random, shape, prices, customer);
  });
  return { prices, orders };
}

/** Every order can be served: change is due and the till can give it exactly. */
export function isServable(order: StallOrder): boolean {
  const change = stallChange(order);
  return change > 0 && canPayExactly(STALL_TILL, change);
}

export const stallChange = (order: StallOrder) => order.note - order.total;

/** How many of each good are on the counter. */
function tally(goods: readonly GoodId[]): Map<GoodId, number> {
  const counts = new Map<GoodId, number>();
  for (const good of goods) counts.set(good, (counts.get(good) ?? 0) + 1);
  return counts;
}

export type CounterResult = 'ok' | 'missing' | 'notWanted' | 'tooMany';
/**
 * The counter against the order. Something the customer didn't ask for, and one too many of
 * something they did, each get their own help; until then the order is still `missing` goods.
 */
export function checkCounter(order: StallOrder, counter: readonly GoodId[]): CounterResult {
  const wanted = new Map(order.lines.map((line) => [line.good, line.count]));
  const placed = tally(counter);
  for (const good of placed.keys()) if (!wanted.has(good)) return 'notWanted';
  for (const [good, count] of placed) if (count > wanted.get(good)!) return 'tooMany';
  for (const [good, count] of wanted) if ((placed.get(good) ?? 0) < count) return 'missing';
  return 'ok';
}

/**
 * Which of the order's pictures are on the counter: one flag per unit, so the bubble ticks
 * off the first apple, then the second.
 */
export function ticks(order: StallOrder, counter: readonly GoodId[]): boolean[] {
  const placed = tally(counter);
  const seen = new Map<GoodId, number>();
  return orderUnits(order).map((good) => {
    const at = seen.get(good) ?? 0;
    seen.set(good, at + 1);
    return at < (placed.get(good) ?? 0);
  });
}

/** The next good the order still needs on the counter, for the "tap here" halo. */
export function nextNeeded(order: StallOrder, counter: readonly GoodId[]): GoodId | null {
  const units = orderUnits(order);
  const flags = ticks(order, counter);
  return units.find((_, index) => !flags[index]) ?? null;
}

export type StallTotalResult = 'ok' | 'double' | 'oneOnly' | 'missing' | 'off';
/**
 * A typed total for the counter. Counting a pair once, typing one price, or leaving one
 * thing out each get their own help, which names the rule and never the amount.
 */
export function checkStallTotal(
  order: StallOrder,
  prices: Readonly<Record<GoodId, number>>,
  typed: number,
): StallTotalResult {
  const cents = typed * EURO;
  if (cents === order.total) return 'ok';
  const pairs = order.lines.filter((line) => line.count > 1);
  const once = order.lines.reduce((sum, line) => sum + prices[line.good], 0);
  if (pairs.length && cents === once) return 'double';
  if (order.lines.some((line) => prices[line.good] === cents)) return 'oneOnly';
  const units = orderUnits(order);
  if (units.length > 2 && units.some((good) => order.total - prices[good] === cents))
    return 'missing';
  return 'off';
}

/** The change counted out with as few coins as the till allows. */
export function isFewestStallChange(order: StallOrder, tray: readonly Denomination[]): boolean {
  const fewest = fewestFromPurse(STALL_TILL, stallChange(order));
  return fewest !== null && tray.length === fewest;
}

/** The day's takings: what the customers paid for their orders. */
export function takings(orders: readonly StallOrder[]): number {
  return orders.reduce((sum, order) => sum + order.total, 0);
}

/** The takings as the hero sorts them at closing time: the fewest notes and coins. */
export function takingsPile(amount: number): Denomination[] {
  return fewestCoins(amount, [2000, 1000, 500, 200, 100]) ?? [];
}

export type TakingsResult = 'ok' | 'pieces' | 'tips' | 'off';
/**
 * The counted takings. Counting the pieces instead of their values, and adding the tip jar
 * in, get their own help.
 */
export function checkTakings(
  pile: readonly Denomination[],
  tips: number,
  typed: number,
): TakingsResult {
  const cents = typed * EURO;
  const amount = total(pile);
  if (cents === amount) return 'ok';
  if (typed === pile.length) return 'pieces';
  if (tips > 0 && cents === amount + tips) return 'tips';
  return 'off';
}

/** How long a customer waits happily, in seconds; 0 without a timer. */
export function patienceSeconds(pace: MarketPace): number {
  return MARKET_PACES.find((item) => item.id === pace)!.seconds * 2;
}

/** A tip coin for a happy customer. Without a timer every customer is happy. */
export const TIP = EURO;
export function tipFor(timed: boolean, patienceLeft: number): number {
  return !timed || patienceLeft > 0 ? TIP : 0;
}

/** Hearts on the patience meter, 3 full to 0, from the share of patience left. */
export function heartsLeft(patienceLeft: number): number {
  return Math.ceil(Math.max(0, Math.min(1, patienceLeft)) * 3);
}
