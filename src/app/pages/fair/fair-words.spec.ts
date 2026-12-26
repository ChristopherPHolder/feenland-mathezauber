import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { fairStages } from './fair-stages';
import { fairTranslations, type FairMessageKey } from './fair-messages';
import {
  allCombos,
  answerOf,
  answersOf,
  barsOf,
  createRound,
  type DrawLine,
  type Help,
  type Task,
} from './fair-tasks';
import { FAIR_PARTS, KINDS, type Bag } from './fair-things';
import { FairWords } from './fair-words';

const LOCALES = ['en', 'de', 'es', 'fr'] as const;
const LINES: readonly DrawLine[] = [
  'drawAlways',
  'drawNever',
  'drawSome',
  'drawAllLucky',
  'drawNoneLucky',
  'drawLikeIt',
  'drawEven',
  'drawSurprise',
];

/** Every question of every level, many rounds of each. */
const TASKS: readonly Task[] = fairStages.flatMap((stage) =>
  Array.from(
    { length: 60 },
    (_, n) => createRound(stage, seeded(n * 31 + stage.stage)).tasks,
  ).flat(),
);

/** What no finished sentence may contain. */
function clean(text: string, where: string) {
  expect(text.trim(), where).not.toBe('');
  expect(text, where).not.toMatch(/[{}]|undefined|null|NaN| {2}/);
  expect(text.charAt(0), where).toBe(text.charAt(0).toLocaleUpperCase());
}

describe.each(LOCALES)('the sentences of the fair in %s', (locale) => {
  const words = new FairWords(locale);

  it('asks every question of every level in whole sentences', () => {
    const asked = new Set<string>();
    for (const task of TASKS) {
      const text = words.question(task);
      clean(text, `${task.kind}`);
      expect(text, text).toMatch(/[.?!]$/);
      // A child of six reads this alone, or hears it from somebody: short.
      expect(text.length, text).toBeLessThan(155);
      asked.add(`${task.kind}`);
      for (const answer of answersOf(task)) expect(words.answer(task, answer)).not.toMatch(/[{}]/);
      expect(new Set(answersOf(task).map((answer) => words.answer(task, answer))).size).toBe(
        answersOf(task).length,
      );
    }
    expect(asked.size).toBe(13);
  });

  it('gives every combination a name of its own', () => {
    for (const task of TASKS) {
      if (task.kind !== 'ways' && task.kind !== 'count') continue;
      const names = allCombos(task).map((combo) => words.combo(task, combo));
      expect(new Set(names).size).toBe(names.length);
      for (const name of names) expect(name).not.toMatch(/[{}]|undefined/);
      task.parts.forEach((_, row) => clean(words.row(task, row), 'row'));
    }
  });

  it('reads out bags and bars', () => {
    const bag: Bag = { red: 3, blue: 1, yellow: 0, green: 2 };
    expect(words.counts(bag).split(', ')).toHaveLength(3);
    for (const task of TASKS.slice(0, 200))
      for (const bar of barsOf(task, bag)) expect(words.bar({ ...bar, count: 4 })).toContain('4');
    for (const kind of KINDS) {
      clean(words.ballMore(kind), kind);
      clean(words.ballLess(kind), kind);
      clean(words.field(0, kind), kind);
    }
  });

  it('says what the draws show, for one hit as well as for many', () => {
    for (const line of LINES)
      for (const [a, b] of [
        [0, 10],
        [1, 10],
        [6, 4],
        [10, 10],
      ])
        clean(words.news({ line, a, b }), line);
  });

  it('proves the dice and the shelf', () => {
    for (const task of TASKS) {
      if (['dice', 'faces', 'spin', 'which', 'sure'].includes(task.kind))
        if (task.kind !== 'dice' || task.dice === 2) clean(words.proof(task), task.kind);
      if (task.kind === 'count') clean(words.waysProof(answerOf(task) as number), 'ways');
    }
  });

  it('has every text, with the same slots as the English one', () => {
    const en = fairTranslations.en;
    const table = fairTranslations[locale];
    expect(Object.keys(table).sort()).toEqual(Object.keys(en).sort());
    const slots = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const key of Object.keys(en) as FairMessageKey[]) {
      expect(table[key].trim(), key).not.toBe('');
      expect(slots(table[key]), key).toEqual(slots(en[key]));
    }
    for (const part of FAIR_PARTS) clean(table[part], part);
  });

  it('helps with a rule, never with the answer', () => {
    const helps: readonly Help[] = [
      'helpCertain',
      'helpPossible',
      'helpImpossible',
      'helpMore',
      'helpSame',
      'helpShare',
      'helpOneBag',
      'helpDie',
      'helpDice',
      'helpSize',
      'helpNotCertain',
      'helpEach',
      'helpWheel',
      'helpTwin',
      'helpTwinRow',
      'helpTwinBoat',
      'helpBan',
      'helpMissingBoat',
      'helpWhich',
      'helpPairSure',
      'helpPairSome',
      'helpPairNever',
      'helpWorst',
      'helpTwinColour',
      'helpLike',
      'helpWidth',
      'helpFaces',
      'helpMissing',
      'helpSum',
      'helpCount',
      'helpCountRow',
    ];
    for (const help of helps) {
      const text = fairTranslations[locale][help];
      expect(text, help).not.toMatch(/\{|\d/);
      expect(text.length, `${help}: ${text}`).toBeLessThan(135);
    }
  });

  it('never sounds like a game of luck', () => {
    const all = Object.values(fairTranslations[locale]).join(' ').toLowerCase();
    expect(all).not.toMatch(
      /jackpot|prize|gewinn|premio|gagné |apuesta|wette|pari |money|geld|dinero|argent|almost won|fast gewonnen/,
    );
  });
});

describe('the forms of the colours', () => {
  const task = TASKS.find((item) => item.kind === 'more')!;
  const known = { ...task, left: 'red', right: 'blue' } as Extract<Task, { kind: 'more' }>;
  it('fit their sentence in every language', () => {
    expect(new FairWords('en').question(known)).toBe('Which is more likely: red or blue?');
    expect(new FairWords('de').question(known)).toBe('Was ist wahrscheinlicher: Rot oder Blau?');
    expect(new FairWords('es').question(known)).toBe('¿Qué es más probable: el rojo o el azul?');
    expect(new FairWords('fr').question(known).replace(/\s/g, ' ')).toBe(
      'Lequel est plus probable : le rouge ou le bleu ?',
    );
    expect(new FairWords('de').wish({ kinds: ['green'], not: false })).toBe(
      'Du ziehst eine grüne Kugel.',
    );
    expect(new FairWords('es').wish({ kinds: ['yellow'], not: true })).toBe(
      'Sacas una bola que no es amarilla.',
    );
    expect(new FairWords('fr').wish({ kinds: ['blue', 'green'], not: false })).toBe(
      'Tu tires une boule bleue ou une verte.',
    );
  });
});
