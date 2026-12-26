import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { marketStage } from './market-levels';
import {
  checkBetter,
  checkOne,
  checkPacks,
  isPackGood,
  packRows,
  takenOf,
  type Pack,
} from './market-offers';
import { EURO } from './market-money';

const rounds = (stage: number, count = 200) =>
  Array.from({ length: count }, (_, seed) => marketStage(`market-${stage}`)!.round(seeded(seed)));
const each = ({ count, price }: Pack) => price / count;

describe('clever shopping', () => {
  it('asks for the price of one, always in whole euros', () => {
    for (const round of rounds(17))
      for (const turn of round) {
        const [pack] = turn.packs!;
        const one = each(pack!) / EURO;
        expect(Number.isInteger(one)).toBe(true);
        expect(isPackGood(turn.good)).toBe(true);
        expect(checkOne(turn, one)).toBe('ok');
        expect(checkOne(turn, pack!.price / EURO)).toBe('oneTotal');
        if (pack!.count !== one) expect(checkOne(turn, pack!.count)).toBe('oneCount');
        expect(checkOne(turn, 99)).toBe('oneOff');
      }
  });

  it('has exactly one best offer, and it is not always the big one or the cheap one', () => {
    let big = 0;
    let low = 0;
    let all = 0;
    for (const round of rounds(18))
      for (const [n, turn] of round.entries()) {
        const packs = turn.packs!;
        const best = packs[turn.best!]!;
        expect(packs).toHaveLength(n >= 5 ? 3 : 2);
        for (const [at, other] of packs.entries()) {
          if (at !== turn.best) expect(each(other)).toBeGreaterThan(each(best));
          expect(checkBetter(turn, at) === 'ok').toBe(at === turn.best);
        }
        if (n < 2) continue;
        all++;
        if (packs.every(({ count }) => count <= best.count)) big++;
        if (packs.every(({ price }) => price >= best.price)) low++;
      }
    expect(big / all).toBeLessThan(0.75);
    expect(low / all).toBeLessThan(0.75);
    const [first, second] = rounds(18, 1)[0]!;
    expect(checkBetter(first!, 1 - first!.best!)).toBe('betterPrice');
    expect(checkBetter(second!, 1 - second!.best!)).toBe('betterCount');
  });

  it('has one cheapest way to fill the list, and buying more never costs less', () => {
    for (const round of rounds(19))
      for (const [n, turn] of round.entries()) {
        const packs = turn.packs!;
        const need = turn.need!;
        const cheapest: number[][] = [];
        const go = (from: number, taken: number[]) => {
          const { count, price } = takenOf(turn, taken);
          if (count >= need) {
            expect(price).toBeGreaterThanOrEqual(turn.price);
            if (price === turn.price) cheapest.push(taken);
            return;
          }
          for (let at = from; at < packs.length; at++) go(at, [...taken, at]);
        };
        go(0, []);
        expect(cheapest).toHaveLength(1);
        const [best] = cheapest;
        expect(checkPacks(turn, best!)).toBe('ok');
        expect(checkPacks(turn, best!.slice(1))).toBe('packsShort');
        expect(checkPacks(turn, [...best!, 0])).toBe('packsOver');
        // Once a round the single ones are the clever choice.
        const singles = Array.from({ length: need }, () => 0);
        expect(checkPacks(turn, singles)).toBe(n === 2 ? 'ok' : 'packsDear');
      }
  });

  it('puts every pack in rows that can be counted', () => {
    for (let count = 1; count <= 10; count++) {
      const { cols, rows } = packRows(count);
      expect(cols).toBeLessThanOrEqual(5);
      expect(cols * rows).toBeGreaterThanOrEqual(count);
      expect(cols * (rows - 1)).toBeLessThan(count);
    }
  });
});
