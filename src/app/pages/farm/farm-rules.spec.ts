import { describe, expect, it } from 'vite-plus/test';
import {
  buy,
  canBuy,
  covers,
  type Farm,
  fastest,
  harvest,
  harvestLater,
  MOST_PLACES,
  nightsToWait,
  type Offer,
  type Pile,
  shopping,
  sleep,
  stuck,
} from './farm-rules';

const HEN: Offer = { ware: 'hen', price: [3, 0, 0] };
const COW: Offer = { ware: 'cow', price: [4, 0, 0] };
const SHEEP: Offer = { ware: 'sheep', price: [0, 2, 0] };
const FENCE: Offer = { ware: 'fence', price: [3, 0, 0] };
const SWAP: Offer = { ware: 'goose', price: [3, 0, 0], swaps: 'hen' };
const farm = (more: Partial<Farm> = {}): Farm => ({ goods: [4, 0, 0], herd: ['hen', 'hen'], places: 6, ...more }); // prettier-ignore

/** The slow, sure way: tries every shopping on every night. */
function slowest(one: Farm, stall: readonly Offer[], order: Pile, most: number): number {
  if (covers(one.goods, order)) return 0;
  if (!most) return 99;
  return 1 + Math.min(...shopping(one, stall).map((next) => slowest(sleep(next.farm), stall, order, most - 1))); // prettier-ignore
}

describe('the farm', () => {
  it('pays with what is there, and every animal gives something in the night', () => {
    const more = buy(farm(), COW);
    expect(more).toMatchObject({ goods: [0, 0, 0], herd: ['hen', 'hen', 'cow'] });
    expect(sleep(more).goods).toEqual([2, 1, 0]);
    expect(harvest(['hen', 'goose', 'cow', 'sheep'])).toEqual([3, 1, 1]);
  });
  it('sells nothing that is too dear, and nothing for a full yard', () => {
    expect(canBuy(farm(), SHEEP)).toBe(false);
    expect(canBuy(farm(), HEN)).toBe(true);
    expect(canBuy(farm({ places: 2 }), HEN)).toBe(false);
  });
  it('counts the nights to wait for a truck', () => {
    expect(nightsToWait(farm(), [4, 0, 0])).toBe(0);
    expect(nightsToWait(farm(), [9, 0, 0])).toBe(3);
    expect(nightsToWait(farm(), [4, 1, 0])).toBe(Infinity);
  });
  it('finds the fewest nights, as trying everything does', () => {
    for (const order of [
      [8, 0, 0],
      [12, 0, 0],
      [6, 2, 0],
      [0, 3, 0],
      [2, 1, 1],
      [0, 0, 2],
    ] as const)
      // prettier-ignore
      expect(fastest(farm(), [HEN, COW, SHEEP], order)!.nights, order.join()).toBe(
        slowest(farm(), [HEN, COW, SHEEP], order, 7),
      );
  });
  it('a chick is a hen after two nights, and lays only then', () => {
    let one = farm({ goods: [0, 0, 0], herd: ['chick'] });
    const seen = [];
    for (let n = 0; n < 4; n++) seen.push([(one = sleep(one)).herd[0], one.goods[0]]);
    expect(seen).toEqual([['pullet', 0], ['hen', 0], ['hen', 1], ['hen', 2]]); // prettier-ignore
    expect(nightsToWait(farm({ goods: [0, 0, 0], herd: ['hen', 'chick'] }), [6, 0, 0])).toBe(4);
    expect(harvestLater(['chick', 'pullet', 'goose'])).toEqual([4, 0, 0]);
  });
  it('a fence makes room, and only up to the biggest yard', () => {
    const full = farm({ places: 2 });
    const more = buy(full, FENCE);
    expect(more).toMatchObject({ goods: [1, 0, 0], places: 4 });
    expect(canBuy(farm({ places: MOST_PLACES }), FENCE)).toBe(false);
    // A cow gets in after all, and nothing is stuck any more.
    expect(stuck(full, [FENCE, COW], [0, 1, 0])).toBe(false);
    expect(stuck(farm({ places: 2 }), [COW], [0, 1, 0])).toBe(true);
    // Shopping puts the fence up first, wherever it stands at the stall.
    const rich = farm({ places: 2, goods: [7, 0, 0] });
    expect(shopping(rich, [COW, FENCE]).some(({ buys }) => buys.length === 2)).toBe(true);
  });
  it('a goose takes the place of the hen she is swapped for', () => {
    const full = farm({ places: 2 });
    expect(buy(full, SWAP)).toEqual({ goods: [1, 0, 0], herd: ['hen', 'goose'], places: 2 });
    expect(canBuy(farm({ herd: ['goose'], places: 2 }), SWAP)).toBe(false);
  });
  it('finds the fewest nights with everything that is new, too', () => {
    const stalls = [[{ ware: 'chick', price: [1, 0, 0] }, HEN], [FENCE, HEN], [HEN, SWAP]] as const; // prettier-ignore
    for (const stall of stalls)
      for (const eggs of [9, 13]) {
        const start = farm({ goods: [2, 0, 0], places: 3 });
        const plan = fastest(start, stall, [eggs, 0, 0])!;
        expect(plan.nights).toBe(slowest(start, stall, [eggs, 0, 0], 6));
        expect(plan.buys.reduce(buy, start)).toEqual(plan.today);
      }
  });
  it('knows when a truck can never be filled', () => {
    const stall = [HEN, COW, SHEEP];
    expect(stuck(farm(), stall, [30, 9, 9])).toBe(false);
    expect(stuck(farm({ places: 3 }), stall, [0, 0, 3])).toBe(true);
    expect(stuck(farm({ places: 4 }), stall, [0, 0, 3])).toBe(false);
    expect(stuck(farm({ places: 2 }), stall, [0, 1, 0])).toBe(true);
    expect(stuck(farm({ places: 2 }), stall, [40, 0, 0])).toBe(false);
    // What is there already needs no animal.
    expect(stuck(farm({ places: 2, goods: [0, 5, 0] }), stall, [9, 5, 0])).toBe(false);
  });
});
