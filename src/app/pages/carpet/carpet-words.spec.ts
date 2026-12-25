import { describe, expect, it } from 'vite-plus/test';
import { loomView, NO_WORK, sumLine } from './carpet-frames';
import { carpetTranslations } from './carpet-messages';
import type { Task } from './carpet-tasks';
import { CarpetWords } from './carpet-words';

const en = new CarpetWords('en', '÷');
const de = new CarpetWords('de', ':');
const fold: Task = { kind: 'fold', strips: 14, knots: 6 };
const share: Task = { kind: 'share', strips: 24, knots: 4 };

describe('the words of the carpets', () => {
  it('writes the sums as each country does', () => {
    expect(en.sign(fold)).toBe('14 × 6');
    expect(de.sign(fold)).toBe('14 · 6');
    expect(en.sign(share)).toBe('96 ÷ 4');
    expect(de.sign(share)).toBe('96 : 4');
  });
  it('ends every turn with the whole way as one line', () => {
    expect(en.equation(fold, { fold: 10 })).toBe('14 × 6 = 60 + 24 = 84');
    expect(en.equation(share, { chunk: 20 })).toBe('96 ÷ 4 = 20 + 4 = 24');
    expect(en.equation({ kind: 'nearly', strips: 19, knots: 6 }, {})).toBe(
      '19 × 6 = 120 − 6 = 114',
    );
    expect(de.equation({ kind: 'tens', strips: 30, knots: 4 }, {})).toBe('30 · 4 = 120');
    expect(en.equation({ kind: 'quarters', strips: 14, knots: 13 }, {})).toBe('14 × 13 = 182');
  });
  it('says over the pad what the number is for', () => {
    const signs = { times: '×', divide: '÷' };
    expect(sumLine(fold, { fold: 10 }, signs)).toBe('10 × 6');
    expect(sumLine(fold, { fold: 10, left: 60 }, signs)).toBe('4 × 6');
    expect(sumLine(fold, { fold: 10, left: 60, right: 24 }, signs)).toBe('60 + 24');
    expect(sumLine(share, { chunk: 20 }, signs)).toBe('96 − 20 × 4');
    expect(sumLine(share, { chunk: 20, rest: 16 }, signs)).toBe('16 ÷ 4');
    expect(sumLine(share, { chunk: 20, rest: 16, more: 4 }, signs)).toBe('96 ÷ 4');
  });
  it('tells a screen reader what hangs there, and gives no answer away', () => {
    const frame = { ...loomView(share, NO_WORK, '×'), towers: 5, lit: 2 };
    const text = en.scene(share, frame);
    expect(text).toContain('96 knots, 4 in every strip');
    expect(text).toContain('2 of 5');
    expect(text).not.toContain('24');
    const cut = {
      ...loomView(fold, { ...NO_WORK, answered: { fold: 10 } }, '×'),
      towers: 5,
      lit: 0,
    };
    expect(en.scene(fold, cut)).toContain('10 × 6, 4 × 6');
  });
  it('has the same slots in every language', () => {
    const slots = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot).sort();
    for (const [locale, messages] of Object.entries(carpetTranslations))
      for (const [key, text] of Object.entries(messages))
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(carpetTranslations.en[key as keyof typeof carpetTranslations.en]),
        );
  });
});
