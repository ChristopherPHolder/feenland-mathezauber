import { describe, expect, it } from 'vite-plus/test';
import {
  alike,
  bestQuestion,
  cleverNeeds,
  leftAfter,
  lettersOf,
  pairsOf,
  placesOf,
  type Question,
  questionId,
  type Resident,
  saysYes,
  type Single,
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
const either = (a: Single, b: Single): Question => ({ kind: 'either', of: [a, b] });
const street = (to: number) => Array.from({ length: to }, (_, id) => one({ id, n: id + 1 }));

describe('the questions of Who Is Still Awake?', () => {
  it('are answered by what somebody wears, holds and by their number', () => {
    const fox = one({ id: 3, animal: 'fox', hat: 'crown', glasses: true, n: 27, places: ['left'] });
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
      [{ kind: 'inside', is: 'tens' }, false],
      [{ kind: 'inside', is: 'sum' }, false],
      [{ kind: 'place', is: 'left' }, true],
      [{ kind: 'place', is: 'top' }, false],
      [either({ kind: 'animal', is: 'bear' }, { kind: 'animal', is: 'fox' }), true],
      [either({ kind: 'animal', is: 'bear' }, { kind: 'even' }), false],
      [{ kind: 'guess', id: 3 }, true],
      [{ kind: 'guess', id: 4 }, false],
    ];
    for (const [question, yes] of answers)
      expect(saysYes(fox, question), questionId(question)).toBe(yes);
    expect(new Set(answers.map(([question]) => questionId(question))).size).toBe(answers.length);
  });

  it('look at both digits of a number', () => {
    const says = (n: number, is: 'tens' | 'sum') => saysYes(one({ n }), { kind: 'inside', is });
    expect([73, 60, 44, 38].map((n) => says(n, 'tens'))).toEqual([true, true, false, false]);
    expect([73, 64, 54, 90].map((n) => says(n, 'sum'))).toEqual([true, true, false, false]);
  });

  it('know the place of every window', () => {
    // Three floors of four windows, from the ground floor up.
    expect(placesOf(0, 3, 4)).toEqual(['ground', 'left', 'edge']);
    expect(placesOf(2, 3, 4)).toEqual(['ground']);
    expect(placesOf(5, 3, 4)).toEqual(['left']);
    expect(placesOf(11, 3, 4)).toEqual(['top', 'edge']);
  });

  it('make one question of two cards, whichever comes first', () => {
    const [a, b] = [{ kind: 'even' }, { kind: 'glasses' }] as const;
    expect(questionId(either(a, b))).toBe(questionId(either(b, a)));
    expect(pairsOf([a, b, { kind: 'over', n: 5 }])).toHaveLength(6);
  });

  it('count who cannot be told apart by a letter', () => {
    const four = street(4);
    expect(alike(four, [{ kind: 'even' }])).toBe(4);
    expect(alike(four, [{ kind: 'even' }, { kind: 'over', n: 3 }])).toBe(2);
    expect(alike(four, [{ kind: 'even' }, { kind: 'over', n: 2 }])).toBe(0);
    const cards = [{ kind: 'even' }, { kind: 'over', n: 2 }, { kind: 'over', n: 3 }] as const;
    expect(lettersOf(four, cards, 2)).toBe(1);
    expect(lettersOf(four, cards, 1)).toBe(0);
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
