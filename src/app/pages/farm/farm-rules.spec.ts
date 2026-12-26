import { describe, expect, it } from 'vite-plus/test';
import {
  buy,
  canBuy,
  covers,
  type Farm,
  fastest,
  harvest,
  nightsToWait,
  type Offer,
  type Pile,
  shopping,
  sleep,
  stuck,
} from './farm-rules';

const HEN: Offer = { beast: 'hen', price: [3, 0, 0] };
const COW: Offer = { beast: 'cow', price: [4, 0, 0] };
const SHEEP: Offer = { beast: 'sheep', price: [0, 2, 0] };
const farm = (more: Partial<Farm> = {}): Farm => ({ goods: [4, 0, 0], herd: ['hen', 'hen'], places: 6, ...more }); // prettier-ignore

/** The slow, sure way: tries every shopping on every night. */
function slowest(one: Farm, stall: readonly Offer[], order: Pile, most: number): number {
  if (covers(one.goods, order)) return 0;
  if (!most) return 99;
  return 1 + Math.min(...shopping(one, stall).map((next) => slowest(sleep(next), stall, order, most - 1))); // prettier-ignore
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
