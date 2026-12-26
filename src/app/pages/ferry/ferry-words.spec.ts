import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { harbourView, NO_WORK } from './ferry-frames';
import { ferryStages } from './ferry-levels';
import { type FerryMessageKey, ferryText, ferryTranslations } from './ferry-messages';
import { answerTo, asksOf, createRound, type Task } from './ferry-tasks';
import { FerryWords } from './ferry-words';

const LOCALES = ['en', 'de', 'es', 'fr'] as const;
const TASKS: readonly Task[] = ferryStages.flatMap((stage) =>
  Array.from(
    { length: 40 },
    (_, n) => createRound(stage, seeded(n * 31 + stage.stage)).tasks,
  ).flat(),
);
const keys = Object.keys(ferryTranslations.en) as FerryMessageKey[];

/** What no finished sentence may contain. */
function clean(text: string, where: string) {
  expect(text.trim(), where).not.toBe('');
  expect(text, where).not.toMatch(/[{}]|undefined|null|NaN| {2}/);
}

describe.each(LOCALES)('the sentences of the harbour in %s', (locale) => {
  const words = new FerryWords(locale);

  it('asks for every crowd in whole, short sentences', () => {
    const asked = new Set<string>();
    for (const task of TASKS)
      for (const ask of asksOf(task)) {
        const text = words.question(task, ask);
        clean(text, task.kind);
        expect(text, text).toMatch(/[.?!]$/);
        expect(text.length, text).toBeLessThan(120);
        // Never "1 penguins", "0 seats".
        expect(text, text).not.toMatch(/\b[01]\b/);
        asked.add(text.replace(/\d+/g, '#'));
      }
    expect(asked.size).toBe(21);
  });

  it('never tells the answer in the question', () => {
    for (const task of TASKS)
      for (const ask of asksOf(task)) {
        if (ask === 'call' || ask === 'send') continue;
        const numbers = words.question(task, ask).match(/\d+/g) ?? [];
        const given = Object.values(task).flat().map(String);
        const known = [...given, `${answerTo(task, asksOf(task)[0]!)}`];
        for (const number of numbers) expect(known, `${ask} ${number}`).toContain(number);
        if (ask === 'count') expect(numbers).not.toContain(`${task.n}`);
      }
  });

  it('writes the turn as an equation that is right', () => {
    for (const task of TASKS) {
      const sent = task.kind === 'fleet' ? [task.boats[0]!, task.boats[1]!, task.boats[0]!] : [];
      const [n, sum] = words.equation(task, sent).split(' = ');
      const worth = (side: string) =>
        side
          .replaceAll(' − ', ' + -')
          .split(' + ')
          .map((part) => part.split(/ [·×] /).reduce((a, b) => a * Number(b), 1))
          .reduce((a, b) => a + b, 0);
      expect(n!.split(' + ')[0]).toBe(`${task.n}`);
      const value = worth(sum!) - (worth(n!) - task.n);
      if (task.kind === 'fleet') expect(value).toBe(sent.reduce((a, b) => a + b, 0));
      else expect(value).toBe(task.n);
      clean(words.proof(task), task.kind);
      expect(words.proof(task)).not.toMatch(/\b[01]\b/);
    }
  });

  it('reads the harbour out without counting a crowd that is the question', () => {
    for (const task of TASKS) {
      const view = harbourView(task, NO_WORK);
      const text = words.scene(view, task.kind !== 'crowd');
      clean(text, task.kind);
      if (task.kind === 'crowd') expect(text).not.toMatch(new RegExp(`\\b${task.n}\\b`));
    }
  });

  it('has every text, with the same slots as the English one', () => {
    const table = ferryTranslations[locale];
    expect(Object.keys(table).sort()).toEqual([...keys].sort());
    const slots = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const key of keys) {
      expect(table[key].trim(), key).not.toBe('');
      expect(slots(table[key]), key).toEqual(slots(ferryTranslations.en[key]));
    }
  });

  it('helps with a rule, never with a number, and scolds nobody', () => {
    const helps = keys.filter((key) => /^help[A-Z]/.test(key));
    expect(helps.length).toBeGreaterThan(12);
    for (const help of helps) {
      const text = ferryText(locale, help);
      expect(text, help).not.toMatch(/\{|\d/);
      expect(text.length, `${help}: ${text}`).toBeLessThan(100);
    }
    for (const key of keys)
      expect(ferryText(locale, key), key).not.toMatch(
        /(?<!\p{L})(wrong|falsch|incorrecto|faux|erreur|error|fehler|mistake)(?!\p{L})/iu,
      );
  });
});
