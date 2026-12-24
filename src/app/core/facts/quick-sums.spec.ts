import { describe, expect, it } from 'vite-plus/test';
import { quickSum, reshuffled, shownSum, sumKey, SumKind, Tier } from './quick-sums';

const seeded =
  (seed = 7) =>
  () =>
    ((seed = (seed * 48271) % 2147483647) % 1000) / 1000;

/** Works out a sum's real value from its text, to check every generated question. */
function solve(text: string): number {
  const [left, right] = text.split(' = ');
  const value = (expression: string) => {
    const [a, op, b, , c] = expression.split(' ');
    if (c) return Number(a) + Number(b) + Number(c);
    if (op === '+') return Number(a) + Number(b);
    if (op === '−') return Number(a) - Number(b);
    if (op === '÷') return Number(a) / Number(b);
    return Number(a) * Number(b);
  };
  if (!right) return value(left);
  const [a, op, b] = left.split(' ');
  const total = Number(right);
  if (a === '?') return op === '+' ? total - Number(b) : total + Number(b);
  return op === '+' ? total - Number(a) : Number(a) - total;
}

describe('quick sums', () => {
  const ranges: Record<SumKind, [number, number]> = {
    add10: [2, 10],
    take10: [1, 9],
    plusMinus20: [1, 20],
    doubles: [6, 21],
    tens100: [10, 100],
    times: [1, 100],
    missing: [1, 20],
    plus100: [1, 100],
    tables: [6, 81],
    share: [2, 9],
    mixed: [1, 100],
  };
  for (const [skill, [min, max]] of Object.entries(ranges) as [SumKind, [number, number]][]) {
    it(`asks right ${skill} sums with four different choices`, () => {
      const random = seeded(skill.length * 13);
      for (let i = 0; i < 450; i++) {
        const q = quickSum(skill, (i % 3) as Tier, random);
        expect(solve(q.text)).toBe(q.answer);
        expect(q.answer).toBeGreaterThanOrEqual(min);
        expect(q.answer).toBeLessThanOrEqual(max);
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices).size).toBe(4);
        expect(q.choices.filter((choice) => choice === q.answer)).toHaveLength(1);
        expect(q.choices.every((choice) => choice >= 0)).toBe(true);
      }
    });
  }

  it('times tables stay in the 2, 5 and 10 rows', () => {
    const random = seeded(3);
    for (let i = 0; i < 200; i++) {
      const [a, , b] = quickSum('times', (i % 3) as Tier, random)
        .text.split(' ')
        .map(Number);
      expect([2, 5, 10].includes(a) || [2, 5, 10].includes(b)).toBe(true);
    }
  });

  it('avoids the sums it is told to, turned-round twins included', () => {
    const random = seeded(11);
    const recent: string[] = [];
    for (let i = 0; i < 200; i++) {
      const next = quickSum('add10', 1, random, recent);
      expect(recent).not.toContain(next.key);
      recent.push(next.key);
      recent.splice(0, recent.length - 4);
    }
    expect(sumKey('4 + 3')).toBe(sumKey('3 + 4'));
    expect(sumKey('5 × 7')).toBe(sumKey('7 × 5'));
    expect(sumKey('9 − 4')).not.toBe(sumKey('4 − 9'));
  });

  it('starts adding at sums of four with no plus one, and steps up through three tiers', () => {
    const random = seeded(5);
    for (let i = 0; i < 200; i++) {
      const easy = quickSum('add10', 0, random);
      expect(easy.answer).toBeGreaterThanOrEqual(4);
      expect(easy.text.split(' ')).not.toContain('1');
    }
    const biggest = (skill: SumKind, tier: Tier) =>
      Math.max(...Array.from({ length: 200 }, () => quickSum(skill, tier, random).answer));
    expect(biggest('add10', 0)).toBeLessThan(biggest('add10', 1));
    expect(biggest('times', 0)).toBeLessThan(biggest('times', 2));
    expect(biggest('doubles', 0)).toBeLessThan(biggest('doubles', 2));
  });

  it('offers the slips children really make', () => {
    const random = seeded(17);
    const seen = (
      skill: SumKind,
      tier: Tier,
      slip: (q: { text: string; answer: number }) => number,
    ) => {
      let count = 0;
      for (let i = 0; i < 200; i++) {
        const q = quickSum(skill, tier, random);
        if (q.choices.includes(slip(q))) count++;
      }
      return count / 200;
    };
    // 7 + ? = 12: adding everything gives 19.
    expect(
      seen('missing', 1, (q) => {
        const [a, , , , sum] = q.text.split(' ');
        return Number(sum) + Number(a === '?' ? q.text.split(' ')[2] : a);
      }),
    ).toBeGreaterThan(0.4);
    // 5 × 7: the next answer in the row.
    expect(
      seen('times', 1, (q) => {
        const [a, , b] = q.text.split(' ').map(Number);
        const row = [5, 2, 10].includes(a) ? a : b;
        return q.answer + row;
      }) +
        seen('times', 1, (q) => {
          const [a, , b] = q.text.split(' ').map(Number);
          const row = [5, 2, 10].includes(a) ? a : b;
          return q.answer - row;
        }),
    ).toBeGreaterThan(0.6);
  });

  it('takes plus and minus to 100 across a ten, and the tables up to 9 × 9', () => {
    const random = seeded(23);
    for (let i = 0; i < 300; i++) {
      for (const tier of [0, 2] as const) {
        const [a, op, b] = quickSum('plus100', tier, random).text.split(' ');
        const ones = (Number(a) % 10) + (op === '+' ? 1 : -1) * (Number(b) % 10);
        expect(ones < 0 || ones > 9).toBe(true);
      }
      const [x, , y] = quickSum('tables', 2, random).text.split(' ').map(Number);
      expect(Math.max(x, y)).toBeGreaterThanOrEqual(6);
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(3);
      const [whole, , by] = quickSum('share', 2, random).text.split(' ').map(Number);
      expect(whole % by).toBe(0);
    }
  });

  it('brings a sum back with its choices in a new order', () => {
    const question = quickSum('times', 1, seeded(2));
    const again = reshuffled(question, seeded(3));
    expect(again.text).toBe(question.text);
    expect([...again.choices].sort((a, b) => a - b)).toEqual(
      [...question.choices].sort((a, b) => a - b),
    );
    expect(again.choices).not.toEqual(question.choices);
  });

  it('adds the question mark only where nothing is hidden', () => {
    expect(shownSum('3 + 4')).toBe('3 + 4 = ?');
    expect(shownSum('7 + ? = 12')).toBe('7 + ? = 12');
  });
});
