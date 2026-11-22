import { describe, expect, it } from 'vite-plus/test';
import type { ComparisonQuestion } from './comparison';
import { mirror, returnSnack, type SnackLine } from './snack-return';

const snack = (left: number, right: number): ComparisonQuestion => ({
  left: { text: String(left), value: left },
  right: { text: String(right), value: right },
  answer: left < right ? '<' : left > right ? '>' : '=',
});
const line = (length: number, golden: number[] = [], back: number[] = []): SnackLine => ({
  questions: Array.from({ length }, (_, index) => snack(index, 100)),
  golden: new Set(golden),
  back: new Set(back),
});

describe('missed snacks swimming back', () => {
  it('swaps the sides so the answer flips, and leaves an equal snack equal', () => {
    expect(
      mirror({ left: { text: '4 × 3', value: 12 }, right: { text: '9', value: 9 }, answer: '>' }),
    ).toEqual({
      left: { text: '9', value: 9 },
      right: { text: '4 × 3', value: 12 },
      answer: '<',
    });
    expect(mirror(snack(6, 6)).answer).toBe('=');
  });
  it('comes back after two other snacks, mirrored, and moves the golden snacks along', () => {
    const next = returnSnack(line(10, [2, 6]), 1);
    expect(next.questions).toHaveLength(11);
    expect(next.questions[4]).toEqual(mirror(snack(1, 100)));
    // The snacks in between keep their place; the ones behind move one along.
    expect(next.questions[2]).toEqual(snack(2, 100));
    expect(next.questions[5]).toEqual(snack(4, 100));
    expect([...next.golden]).toEqual([2, 7]);
    expect([...next.back]).toEqual([4]);
  });
  it('always keeps the big fish last and never brings back the big fish itself', () => {
    const late = returnSnack(line(10), 8);
    expect(late.questions[9]).toEqual(mirror(snack(8, 100)));
    expect(late.questions[10]).toEqual(snack(9, 100));
    const boss = line(10);
    expect(returnSnack(boss, 9)).toBe(boss);
  });
  it('moves earlier returns along when a new one lands in front of them', () => {
    const first = returnSnack(line(12), 5);
    expect([...first.back]).toEqual([8]);
    const second = returnSnack(first, 4);
    expect([...second.back].sort((a, b) => a - b)).toEqual([7, 9]);
    expect(second.questions[7]).toEqual(mirror(snack(4, 100)));
    expect(second.questions[9]).toEqual(mirror(snack(5, 100)));
  });
});
