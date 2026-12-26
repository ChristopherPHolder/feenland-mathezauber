import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { LEAF, leafRange } from './clever-snacks';
import { compare, comparisonStage, createComparisonRound } from './comparison';

const rounds = (id: string, count = 200) =>
  Array.from({ length: count }, (_, seed) =>
    createComparisonRound(comparisonStage(id)!, seeded(seed + 1)),
  );

describe('snacks that ask for a clever look', () => {
  it('hides digits that cannot change which side is bigger', () => {
    expect(leafRange('5🍃')).toEqual([50, 59]);
    expect(leafRange('🍃3')).toEqual([13, 93]);
    const ways = new Set<string>();
    for (const round of rounds('crocodile-18')) {
      expect(round).toHaveLength(12);
      let leaves = 0;
      for (const { left, right, answer } of round) {
        const range = (text: string) =>
          text.includes(LEAF)
            ? leafRange(text)
            : [Number(text), Number(text)].map((n) => (Number.isNaN(n) ? left.value : n));
        const [a, b] = [range(left.text), range(right.text)];
        if (`${left.text}${right.text}`.includes(LEAF)) {
          leaves++;
          expect(answer).not.toBe('=');
          // Whatever is under the leaf, the answer stays.
          for (const x of a) for (const y of b) expect(compare(x, y)).toBe(answer);
          ways.add(`${left.text}|${right.text}`.replace(/\d/g, '0'));
        } else expect(answer).toBe('=');
        for (const side of [left, right])
          if (side.text.includes(LEAF)) {
            const digits = [...String(side.value)];
            expect(digits).toHaveLength([...side.text].length);
            [...side.text].forEach((d, i) => d !== LEAF && expect(digits[i]).toBe(d));
          }
        expect(compare(left.value, right.value)).toBe(answer);
      }
      expect(leaves).toBe(10);
    }
    expect(ways.size).toBeGreaterThan(10);
  });

  it('measures both sides in the same small unit', () => {
    const factor: Record<string, number> = {
      cm: 1,
      m: 100,
      mm: 0.1,
      g: 1,
      kg: 1000,
      min: 1,
      h: 60,
    };
    let trap = 0;
    let all = 0;
    for (const round of rounds('crocodile-19'))
      for (const { left, right, answer } of round) {
        const read = (text: string) => {
          const [n, unit] = text.split('\u00a0');
          return { n: Number(n), size: Number(n) * factor[unit!]!, unit: unit! };
        };
        const [a, b] = [read(left.text), read(right.text)];
        expect(a.unit).not.toBe(b.unit);
        expect(Math.min(a.n, b.n)).toBeGreaterThan(0);
        expect(compare(Math.round(a.size * 10), Math.round(b.size * 10))).toBe(answer);
        all++;
        if (answer !== '=' && a.n > b.n !== a.size > b.size) trap++;
      }
    // Often the bigger number is on the smaller side.
    expect(trap).toBeGreaterThan(all / 5);
  });

  it('changes one thing only between two nearly equal sums', () => {
    for (const round of rounds('crocodile-20')) {
      expect(round.filter(({ answer }) => answer === '=')).toHaveLength(4);
      for (const { left, right, answer } of round) {
        const [a, sign, b] = left.text.split(' ');
        const [c, other, d] = right.text.split(' ');
        expect(sign).toBe(other);
        expect(left.text).not.toBe(right.text);
        expect(compare(left.value, right.value)).toBe(answer);
        if (answer !== '=') {
          expect(a === c || b === d).toBe(true);
          expect(Math.abs(left.value - right.value)).toBeLessThanOrEqual(9);
        }
        for (const side of [left, right]) {
          expect(side.value).toBeGreaterThan(0);
          expect(side.value).toBeLessThanOrEqual(100);
        }
      }
    }
  });
});
