import { describe, expect, it } from 'vite-plus/test';
import { practiceLevels, questionPool } from '../../core/practice';
import { schoolbookLevels } from '../../core/schoolbook/schoolbook';
import { practiceBattle } from './practice-battle';
import { CHOICES, spellChoices } from './spell-choices';
import { thinkingSeconds } from './thinking-time';

/** A small repeatable random source; the first draws of a tiny seed are skipped. */
function seeded(seed: number): () => number {
  let n = (seed * 7919 + 13) % 2147483647;
  const next = () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
  for (let skip = 0; skip < 5; skip++) next();
  return next;
}

describe('spell choices', () => {
  it('offers five different gems with the answer, inside the stage range, on every stage', () => {
    // Checked plainly and asserted once: a few thousand facts, kept fast on a slow runner.
    const problems: string[] = [];
    for (const level of practiceLevels)
      for (const difficulty of ['easy', 'medium', 'hard'] as const)
        for (const question of questionPool(level.practice!, difficulty)) {
          const top = Math.max(question.answer, level.practice!.max);
          const choices = spellChoices(question, level.practice!.max, seeded(question.answer + 7));
          const fair =
            choices.length === CHOICES &&
            new Set(choices).size === CHOICES &&
            choices.includes(question.answer) &&
            choices.every(
              (choice, index) =>
                choice >= 0 && choice <= top && (index === 0 || choice > choices[index - 1]!),
            );
          if (!fair) problems.push(`${level.id} ${question.text}: ${choices.join(' ')}`);
        }
    expect(problems).toEqual([]);
  });
  it('offers five fair gems for every school-book lesson played in the castle', () => {
    for (const level of schoolbookLevels)
      for (let seed = 1; seed <= 5; seed++)
        for (const encounter of practiceBattle(level.practice!, 'medium', [], seeded(seed)).wave
          .encounters) {
          const choices = encounter.choices!;
          expect(new Set(choices).size).toBe(CHOICES);
          expect(choices).toContain(encounter.question!.answer);
          expect(Math.min(...choices)).toBeGreaterThanOrEqual(0);
        }
  });
  it('puts the answer in every position, also once it is 30 or more', () => {
    for (const text of ['Half of 48 = □', '60 − □ = 13', '7 × 8 = □', '9 × 6 = □']) {
      const answer = { 'Half of 48 = □': 24, '60 − □ = 13': 47, '7 × 8 = □': 56 }[text] ?? 54;
      const positions = new Set(
        Array.from({ length: 200 }, (_, seed) =>
          spellChoices({ text, answer }, 100, seeded(seed + 1)).indexOf(answer),
        ),
      );
      expect([...positions].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4]);
    }
  });
  it('offers the neighbouring facts and the sum for a product, not just numbers in a row', () => {
    const related = [49, 63, 42, 70, 48, 64, 40, 72, 15];
    for (let seed = 1; seed <= 50; seed++) {
      const choices = spellChoices({ text: '7 × 8 = □', answer: 56 }, 100, seeded(seed));
      expect(choices.filter((choice) => choice !== 56).every((c) => related.includes(c))).toBe(
        true,
      );
    }
    // A tiny fact has too few neighbours and fills up next to the answer.
    expect(spellChoices({ text: '1 × 2 = □', answer: 2 }, 100, seeded(3))).toContain(2);
  });
  it('keeps the gems of a sharing fact near the small numbers', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const choices = spellChoices({ text: '90 ÷ 9 = □', answer: 10 }, 100, seeded(seed));
      expect(Math.max(...choices)).toBeLessThanOrEqual(12);
    }
  });
});

describe('thinking time', () => {
  it('gives recalled facts a shorter ring than sums worked out in steps', () => {
    expect(thinkingSeconds('steady', 'crossing')).toBe(45);
    expect(thinkingSeconds('quick', 'crossing')).toBe(20);
    expect(thinkingSeconds('steady', 'times')).toBe(20);
    expect(thinkingSeconds('quick', 'division')).toBe(12);
    expect(thinkingSeconds('steady')).toBe(45);
  });
});
