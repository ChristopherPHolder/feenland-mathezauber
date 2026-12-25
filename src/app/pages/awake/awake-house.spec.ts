import { describe, expect, it } from 'vite-plus/test';
import {
  bestQuestion,
  cleverNeeds,
  leftAfter,
  type Question,
  questionId,
  type Resident,
  saysYes,
  worstLeft,
} from './awake-house';
import { dialQuestions } from './awake-stages';

const one = (more: Partial<Resident>): Resident => ({
  id: 0,
  animal: 'bear',
  hat: 'none',
  glasses: false,
  pyjamas: 'dots',
  thing: 'mug',
  n: 12,
  ...more,
});
const street = (to: number) => Array.from({ length: to }, (_, id) => one({ id, n: id + 1 }));

describe('the questions of Who Is Still Awake?', () => {
  it('are answered by what somebody wears, holds and by their number', () => {
    const fox = one({ id: 3, animal: 'fox', hat: 'crown', glasses: true, n: 27 });
    const answers: readonly (readonly [Question, boolean])[] = [
      [{ kind: 'animal', is: 'fox' }, true],
      [{ kind: 'animal', is: 'cat' }, false],
      [{ kind: 'hat', is: 'crown' }, true],
      [{ kind: 'hat', is: 'cap' }, false],
      [{ kind: 'glasses' }, true],
      [{ kind: 'pyjamas', is: 'stars' }, false],
      [{ kind: 'thing', is: 'mug' }, true],
      [{ kind: 'over', n: 26 }, true],
      // Bigger than 27 is not 27 itself.
      [{ kind: 'over', n: 27 }, false],
      [{ kind: 'even' }, false],
      [{ kind: 'table', n: 3 }, true],
      [{ kind: 'table', n: 5 }, false],
      [{ kind: 'ones', n: 7 }, true],
      [{ kind: 'guess', id: 3 }, true],
      [{ kind: 'guess', id: 4 }, false],
    ];
    for (const [question, yes] of answers)
      expect(saysYes(fox, question), questionId(question)).toBe(yes);
    expect(new Set(answers.map(([question]) => questionId(question))).size).toBe(answers.length);
  });

  it('halve a street best in the middle', () => {
    const ten = street(10);
    expect(worstLeft(ten, { kind: 'over', n: 1 })).toBe(9);
    expect(worstLeft(ten, { kind: 'over', n: 5 })).toBe(5);
    expect(bestQuestion(ten, dialQuestions(10))).toEqual({ kind: 'over', n: 5 });
    expect(leftAfter(ten, { kind: 'over', n: 5 }, false).map(({ n }) => n)).toEqual([
      1, 2, 3, 4, 5,
    ]);
  });

  it('find one of a hundred with seven of them', () => {
    expect(cleverNeeds(street(100), dialQuestions(100))).toBe(7);
    expect(cleverNeeds(street(64), dialQuestions(64))).toBe(6);
    expect(cleverNeeds(street(1), [])).toBe(0);
  });

  it('say so when two in the house cannot be told apart', () => {
    const twins = [one({ id: 0 }), one({ id: 1 })];
    expect(cleverNeeds(twins, [{ kind: 'glasses' }, { kind: 'even' }])).toBe(null);
    expect(bestQuestion(twins, [{ kind: 'glasses' }])).toBe(null);
  });
});
