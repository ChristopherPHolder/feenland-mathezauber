import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { allSeatings, holds, type Seating, solve } from './express-clues';
import { brokenClue, nextClue, otherSeating, wordHint } from './express-hints';
import { createJourney, expressStages, type SeatRiddle } from './express-riddles';

const RIDDLES = expressStages.flatMap((stage) =>
  Array.from({ length: 12 }, (_, seed) => createJourney(stage, seeded(seed + 100)).riddles)
    .flat()
    .filter((riddle): riddle is SeatRiddle => riddle.mode === 'seat'),
);

describe('help on the platform', () => {
  it('has the passenger speak whose clue is not kept, and nobody when all are', () => {
    for (const riddle of RIDDLES) {
      if (riddle.fib !== null) continue;
      const { clues, setting, solution } = riddle;
      expect(brokenClue(riddle, solution)).toBeNull();
      for (const seating of allSeatings(setting).slice(0, 12)) {
        const broken = brokenClue(riddle, seating);
        const wrong = clues.filter((clue) => !holds(clue, seating, setting));
        if (broken === null) expect(wrong).toEqual([]);
        else expect(wrong).toContain(clues[broken]);
      }
    }
  });

  it('shines on the clue to begin with, and goes on when that one is used', () => {
    for (const riddle of RIDDLES) {
      const { deduction, solution } = riddle;
      expect(nextClue(riddle, {})).toBe(deduction.steps[0]!.clue);
      // Seat everybody the first clues give; the lamp then stands on a later step.
      const seating: Partial<Record<string, number>> = {};
      for (const { seats } of deduction.steps) {
        const now = nextClue(riddle, seating as Seating);
        expect(now).not.toBeNull();
        for (const thing of seats) seating[thing] = solution[thing]!;
      }
      expect(nextClue(riddle, seating as Seating)).toBeNull();
    }
  });

  it('says nothing once everybody sits, right or wrong, so the lamp is no way to test', () => {
    for (const riddle of RIDDLES)
      for (const seating of allSeatings(riddle.setting).slice(0, 6))
        expect(nextClue(riddle, seating)).toBeNull();
  });

  it('shows why a clue is needed: another seating that keeps all the others', () => {
    for (const riddle of RIDDLES) {
      if (riddle.spare === null) continue;
      const { clues, setting, solution } = riddle;
      clues.forEach((clue, index) => {
        const other = otherSeating(riddle, index);
        const rest = clues.filter((_, at) => at !== index);
        expect(rest.every((one) => holds(one, other, setting))).toBe(true);
        if (index === riddle.spare) expect(other).toEqual(solution);
        else expect(holds(clue, other, setting)).toBe(false);
      });
      expect(solve(clues, setting)).toHaveLength(1);
    }
  });

  it('explains the words of the clue, "directly behind" and "behind" not alike', () => {
    const close = wordHint({ kind: 'behind', who: 'fox', of: 'owl', close: true }, 'train');
    const far = wordHint({ kind: 'behind', who: 'fox', of: 'owl', close: false }, 'train');
    expect(close).not.toBe(far);
    expect(wordHint({ kind: 'between', who: 'fox', of: 'owl', and: 'pig' }, 'train')).toBe(
      'hintBetween',
    );
    const pass = { type: 'pass', place: 2 } as const;
    const passed = { type: 'passed', from: 2, count: 1 } as const;
    expect(wordHint({ kind: 'overtake', who: 'you', ask: pass }, 'you')).toBe('hintPass');
    expect(wordHint({ kind: 'overtake', who: 'you', ask: passed }, 'you')).toBe('hintPassed');
  });
});
