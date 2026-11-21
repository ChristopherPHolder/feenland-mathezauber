import { describe, expect, it } from 'vite-plus/test';
import {
  basketCost,
  checkErrand,
  errandBaskets,
  errandById,
  ERRAND_IDS,
  ERRANDS,
  parseErrandStickers,
  purseOf,
} from './market-errands';
import { marketTranslations } from './market-messages';
import { canPayExactly } from './market-money';

describe('Fairy Market errands', () => {
  it('can always be bought from the purse, and paid exactly', () => {
    expect(ERRANDS.map((errand) => errand.id)).toEqual([...ERRAND_IDS]);
    for (const errand of ERRANDS) {
      const fitting = errandBaskets(errand).filter(
        (basket) => basketCost(basket) <= purseOf(errand),
      );
      expect(fitting.length, errand.id).toBeGreaterThan(0);
      for (const basket of fitting)
        expect(canPayExactly(errand.purse, basketCost(basket)), basket.join()).toBe(true);
    }
  });

  it('leaves a real choice: a free line has several goods, and a present may not fit', () => {
    expect(errandBaskets(errandById('rosa')).length).toBeGreaterThan(1);
    const moss = errandById('moss');
    const costs = errandBaskets(moss).map(basketCost);
    expect(costs.some((cost) => cost > purseOf(moss))).toBe(true);
    expect(costs.some((cost) => cost <= purseOf(moss))).toBe(true);
  });

  it('ticks the list off by count and keeps what does not belong as extra', () => {
    const bruno = errandById('bruno');
    const half = checkErrand(bruno, ['cookie', 'honey']);
    expect(half.lines.map((line) => [line.have, line.need, line.done])).toEqual([
      [1, 2, false],
      [1, 1, true],
    ]);
    expect(half.complete).toBe(false);
    expect(checkErrand(bruno, ['cookie', 'honey', 'cookie']).complete).toBe(true);
    const over = checkErrand(bruno, ['cookie', 'honey', 'cookie', 'cookie', 'kite']);
    expect(over.extras).toEqual(['cookie', 'kite']);
    expect(over.complete).toBe(false);
  });

  it('fills a free choice with any good that fits it', () => {
    const rosa = errandById('rosa');
    const check = checkErrand(rosa, ['cupcake', 'flower']);
    expect(check.complete).toBe(true);
    expect(check.lines[1].good).toBe('cupcake');
    expect(checkErrand(rosa, ['honey', 'flower']).extras).toEqual(['honey']);
    expect(checkErrand(errandById('moss'), ['cupcake', 'book', 'cupcake']).complete).toBe(true);
  });

  it('never puts an amount to work out in the list words', () => {
    for (const messages of Object.values(marketTranslations))
      for (const key of [
        'errandLineTodo',
        'errandLineDone',
        'errandReady',
        'errandOverPurse',
      ] as const)
        expect(messages[key]).not.toMatch(/\{(amount|total|price)\}/);
  });

  it('reads stickers saved on the device and ignores anything else', () => {
    expect(parseErrandStickers({ version: 1, done: ['pip', 'nobody', 'bruno'] })).toEqual([
      'bruno',
      'pip',
    ]);
    expect(parseErrandStickers({ version: 2, done: ['pip'] })).toEqual([]);
    expect(parseErrandStickers(null)).toEqual([]);
  });
});
