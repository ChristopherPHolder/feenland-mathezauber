import { describe, expect, it } from 'vite-plus/test';
import { GOODS } from './market-levels';
import { seeded } from '../../core/random';
import { EURO } from './market-money';
import {
  checkCounter,
  checkStallTotal,
  checkTakings,
  heartsLeft,
  isFewestStallChange,
  isServable,
  nextNeeded,
  noteFor,
  orderUnits,
  patienceSeconds,
  STALL_CUSTOMERS,
  stallChange,
  stallDay,
  StallOrder,
  takings,
  takingsPile,
  ticks,
  tipFor,
} from './market-stall-day';

const prices = Object.fromEntries(GOODS.map((good) => [good.id, good.from * EURO])) as Record<
  (typeof GOODS)[number]['id'],
  number
>;
// apple 1, cookie 1, cupcake 2, honey 3, ball 4.
const order = (lines: StallOrder['lines'], note = 1000): StallOrder => ({
  customer: 'fox',
  lines,
  total: lines.reduce((sum, line) => sum + prices[line.good] * line.count, 0),
  note: note as StallOrder['note'],
});

describe('the shop day generator', () => {
  const days = Array.from({ length: 300 }, (_, seed) => stallDay(seeded(seed)));

  it('brings six customers, never the same animal twice in a row', () => {
    for (const day of days) {
      expect(day.orders).toHaveLength(STALL_CUSTOMERS);
      day.orders.slice(1).forEach((order, index) => {
        expect(order.customer).not.toBe(day.orders[index].customer);
      });
    }
  });

  it('starts with one thing and grows to three, with pairs later in the day', () => {
    for (const day of days) {
      expect(day.orders.map((order) => orderUnits(order).length)).toEqual([1, 2, 2, 2, 3, 3]);
      expect(day.orders[2].lines).toHaveLength(1);
      expect(day.orders[2].lines[0].count).toBe(2);
      for (const order of day.orders) {
        const goods = order.lines.map((line) => line.good);
        expect(new Set(goods).size).toBe(goods.length);
      }
    }
  });

  it('prices every good in whole euros near the cheap end of its range', () => {
    for (const day of days)
      for (const good of GOODS) {
        const price = day.prices[good.id];
        expect(price % EURO).toBe(0);
        expect(price).toBeGreaterThanOrEqual(good.from * EURO);
        expect(price).toBeLessThanOrEqual(Math.min(good.to, good.from + 1) * EURO);
      }
  });

  it('keeps every order small, paid with a bigger note, and servable from the till', () => {
    for (const day of days)
      for (const order of day.orders) {
        expect(order.total).toBeGreaterThanOrEqual(2 * EURO);
        expect(order.total).toBeLessThanOrEqual(15 * EURO);
        expect(order.total).toBe(
          order.lines.reduce((sum, line) => sum + day.prices[line.good] * line.count, 0),
        );
        expect(order.note).toBeGreaterThan(order.total);
        expect(isServable(order)).toBe(true);
      }
  });

  it('keeps the takings countable with two digits', () => {
    for (const day of days) expect(takings(day.orders)).toBeLessThan(100 * EURO);
  });

  it('replays the same day from the same seed', () => {
    expect(stallDay(seeded(7))).toEqual(stallDay(seeded(7)));
  });

  it('picks the smallest note that leaves change', () => {
    expect(noteFor(400)).toBe(500);
    expect(noteFor(500)).toBe(1000);
    expect(noteFor(999)).toBe(1000);
    expect(noteFor(1000)).toBe(2000);
  });
});

describe('the counter', () => {
  const two = order([
    { good: 'apple', count: 2 },
    { good: 'honey', count: 1 },
  ]);

  it('waits for every picture on the order', () => {
    expect(checkCounter(two, [])).toBe('missing');
    expect(checkCounter(two, ['apple', 'honey'])).toBe('missing');
    expect(checkCounter(two, ['honey', 'apple', 'apple'])).toBe('ok');
  });

  it('spots something the customer did not ask for, and one too many', () => {
    expect(checkCounter(two, ['apple', 'ball'])).toBe('notWanted');
    expect(checkCounter(two, ['apple', 'apple', 'apple'])).toBe('tooMany');
  });

  it('ticks off the order one picture at a time', () => {
    expect(ticks(two, ['apple'])).toEqual([true, false, false]);
    expect(ticks(two, ['honey', 'apple', 'apple'])).toEqual([true, true, true]);
    expect(nextNeeded(two, ['apple'])).toBe('apple');
    expect(nextNeeded(two, ['apple', 'apple'])).toBe('honey');
    expect(nextNeeded(two, ['apple', 'apple', 'honey'])).toBeNull();
  });
});

describe('ringing up', () => {
  it('accepts the total', () => {
    const pair = order([
      { good: 'honey', count: 2 },
      { good: 'cupcake', count: 1 },
    ]);
    expect(checkStallTotal(pair, prices, 8)).toBe('ok');
  });

  it('names counting a pair once, typing one price, and leaving one thing out', () => {
    const pair = order([
      { good: 'honey', count: 2 },
      { good: 'cupcake', count: 1 },
    ]);
    expect(checkStallTotal(pair, prices, 5)).toBe('double');
    expect(checkStallTotal(pair, prices, 3)).toBe('oneOnly');
    expect(checkStallTotal(pair, prices, 6)).toBe('missing');
    expect(checkStallTotal(pair, prices, 9)).toBe('off');
  });
});

describe('change and takings', () => {
  it('counts change from the note and rewards the fewest coins', () => {
    const one = order([{ good: 'honey', count: 1 }], 1000);
    expect(stallChange(one)).toBe(700);
    expect(isFewestStallChange(one, [500, 200])).toBe(true);
    expect(isFewestStallChange(one, [200, 200, 200, 100])).toBe(false);
  });

  it('sorts the takings into the fewest notes and coins', () => {
    expect(takingsPile(4800)).toEqual([2000, 2000, 500, 200, 100]);
  });

  it('names counting pieces and adding the tip jar', () => {
    const pile = takingsPile(4800);
    expect(checkTakings(pile, 300, 48)).toBe('ok');
    expect(checkTakings(pile, 300, 5)).toBe('pieces');
    expect(checkTakings(pile, 300, 51)).toBe('tips');
    expect(checkTakings(pile, 0, 51)).toBe('off');
  });
});

describe('patience and tips', () => {
  it('runs only with a timer', () => {
    expect(patienceSeconds('off')).toBe(0);
    expect(patienceSeconds('fast')).toBeGreaterThan(0);
    expect(patienceSeconds('relaxed')).toBeGreaterThan(patienceSeconds('fast'));
  });

  it('tips every customer without a timer, and happy ones with it', () => {
    expect(tipFor(false, 0)).toBe(EURO);
    expect(tipFor(true, 0.2)).toBe(EURO);
    expect(tipFor(true, 0)).toBe(0);
  });

  it('shows patience as three hearts', () => {
    expect(heartsLeft(1)).toBe(3);
    expect(heartsLeft(0.5)).toBe(2);
    expect(heartsLeft(0.1)).toBe(1);
    expect(heartsLeft(0)).toBe(0);
  });
});
