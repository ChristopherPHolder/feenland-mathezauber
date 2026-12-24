import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { pastureStages } from './pasture-levels';
import { pastureTranslations, type PastureMessageKey } from './pasture-messages';
import {
  answersOf,
  askOf,
  createRound,
  finished,
  funIn,
  type Play,
  type Task,
} from './pasture-tasks';
import { PastureWords } from './pasture-words';
import { allCells, fenceOf } from './pasture-shapes';

const LOCALES = ['en', 'de', 'es', 'fr'] as const;
/** Every order of every level, many rounds of each. */
const TASKS: readonly Task[] = pastureStages.flatMap((stage) =>
  Array.from(
    { length: 40 },
    (_, n) => createRound(stage, seeded(n * 31 + stage.stage)).tasks,
  ).flat(),
);

/** What no finished sentence may contain. */
function clean(text: string, where: string) {
  expect(text.trim(), where).not.toBe('');
  expect(text, where).not.toMatch(/[{}]|undefined|null|NaN| {2}/);
  const first = text.replace(/^[¡¿]/, '').charAt(0);
  expect(first, where).toBe(first.toLocaleUpperCase());
}

describe.each(LOCALES)('the sentences of the meadows in %s', (locale) => {
  const words = new PastureWords(locale);

  it('asks for every meadow of every level in whole sentences', () => {
    const asked = new Set<string>();
    for (const task of TASKS)
      for (const asking of [false, true]) {
        const text = words.question(task, 'Ember', asking);
        clean(text, task.from);
        expect(text, text).toMatch(/[.?!]$/);
        // A child of six reads this alone, or hears it from somebody: short.
        expect(text.length, text).toBeLessThan(180);
        // Never "1 tiles"; only a crossed-out rectangle may be 6 by 1.
        if (!(task.kind === 'lay' && task.order.not)) expect(text).not.toMatch(/\b[01]\b/);
        asked.add(text.replace(/\d+/g, '#'));
      }
    expect(asked.size).toBeGreaterThan(22);
  });

  it('names every answer, each once', () => {
    for (const task of TASKS) {
      const what = askOf(task)?.what ?? 'tiles';
      const names = answersOf(task).map((answer) => words.answer(what, answer));
      expect(new Set(names).size).toBe(names.length);
      for (const name of names) expect(name).not.toMatch(/[{}]|undefined/);
    }
  });

  it('says what is to be seen in a finished meadow, and what the dragon does there', () => {
    const said = new Set<Play>();
    for (const task of TASKS) {
      const laid = task.kind === 'lay' ? task.plot.slice(0, task.order.tiles ?? 99) : [];
      const cells = finished(task, laid);
      clean(words.proof(task, cells), task.from);
      const fun = funIn(task.grid, cells, task.things);
      clean(words.play(fun, 'Ember'), fun.play);
      said.add(fun.play);
    }
    for (const play of ['dash', 'nap', 'hide', 'drink', 'romp'] as const)
      clean(words.play({ play, cells: [] }, 'Ember'), play);
    expect(said.size).toBeGreaterThan(2);
  });

  it('reads the ground out, tile by tile and side by side', () => {
    for (const task of TASKS) {
      const text = words.scene(task, [], task.kind === 'count' ? task.standing : []);
      clean(text, task.from);
    }
    const grid = { cols: 3, rows: 2 };
    const cells = allCells(grid);
    expect(new Set(cells.map((cell) => words.cell(grid, cell))).size).toBe(6);
    const sides = fenceOf(grid, cells).map((edge) => words.side(grid, cells, edge));
    expect(new Set(sides).size).toBe(10);
    sides.forEach((side) => clean(side, 'side'));
  });

  it('has every text, with the same slots as the English one', () => {
    const en = pastureTranslations.en;
    const table = pastureTranslations[locale];
    expect(Object.keys(table).sort()).toEqual(Object.keys(en).sort());
    const slots = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const key of Object.keys(en) as PastureMessageKey[]) {
      expect(table[key].trim(), key).not.toBe('');
      expect(slots(table[key]), key).toEqual(slots(en[key]));
    }
  });

  it('helps with a rule, never with the answer', () => {
    const helps = Object.keys(pastureTranslations.en).filter((key) => /^help[A-Z]/.test(key));
    expect(helps.length).toBeGreaterThan(25);
    for (const help of helps) {
      const text = pastureTranslations[locale][help as PastureMessageKey];
      expect(text, help).not.toMatch(/\{|\d/);
      expect(text.length, `${help}: ${text}`).toBeLessThan(135);
    }
  });
});

it('does not give the number away while the ground is read out', () => {
  // The bare plot and the signs name places and lengths; the child still has to put them together.
  for (const task of TASKS)
    if (task.kind === 'count' && task.signs)
      expect(new PastureWords('en').scene(task, [], [])).not.toContain(`: ${task.cells.length}.`);
});
