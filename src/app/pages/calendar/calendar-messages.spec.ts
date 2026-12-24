import { describe, expect, it } from 'vite-plus/test';
import { locales, type Locale } from '../../core/messages';
import { seeded } from '../../core/random';
import { hintFor } from './calendar-hints';
import { calendarText, calendarTranslations } from './calendar-messages';
import { cardText, placeName, question, questionKey } from './calendar-question';
import {
  type Answer,
  calendarStages,
  createGuests,
  doorsOf,
  meaningOf,
  type Task,
  type TaskKind,
} from './calendar-tasks';
import { MONTHS, WEEKDAYS } from './calendar-dates';

const some: Task[] = Array.from({ length: 150 }, (_, seed) =>
  calendarStages.flatMap(
    (stage) =>
      createGuests(stage, seeded(seed + 1), [
        { kind: seed % 2 ? 'birthday' : 'family', month: 5, day: 1 },
      ]).tasks,
  ),
).flat();

/** Everything that can be tapped for a task. */
function choices(task: Task): Answer[] {
  switch (task.tap) {
    case 'cards':
      return [...task.cards];
    case 'windows':
      return MONTHS.map((month): Answer => `m${month}`);
    case 'doors':
      return doorsOf(task.page!).map(({ answer }) => answer);
    default:
      return WEEKDAYS.map((weekday): Answer => `w${weekday}`);
  }
}

const NONE = /\{\w+\}|undefined|null|NaN| {2}/;

describe('the words of the Calendar House', () => {
  it('has every text in every language, with the same gaps', () => {
    const gaps = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(([gap]) => gap).sort();
    for (const [key, text] of Object.entries(calendarTranslations.en))
      for (const locale of locales) {
        const other = calendarTranslations[locale][key as 'title'];
        expect(other, `${locale} ${key}`).toBeTruthy();
        expect(gaps(other), `${locale} ${key}`).toEqual(gaps(text));
      }
  });

  it('asks every question in whole sentences', () => {
    const asked = new Map<Locale, Set<string>>();
    for (const locale of locales) {
      const keys = new Set<string>();
      for (const task of some) {
        const text = question(locale, task);
        expect(text, text).not.toMatch(NONE);
        expect(text, text).toMatch(/[?!]$/);
        keys.add(questionKey(task));
      }
      asked.set(locale, keys);
    }
    const all = Object.keys(calendarTranslations.en).filter((key) => key.startsWith('ask'));
    expect([...asked.get('en')!].sort()).toEqual(all.sort());
  });

  it('speaks each language as its children do', () => {
    const say = (locale: Locale, kind: TaskKind, said: Task['said'], back = false) =>
      question(locale, { kind, said, back, own: null });
    const march = { year: 2027, month: 3, day: 17 } as const;
    const first = { year: 2027, month: 4, day: 1 } as const;
    expect(say('en', 'days', { weekday: 2, n: 3 })).toBe(
      'Today is Tuesday. Which day is it in 3 days?',
    );
    expect(say('de', 'near', { weekday: 2, n: 2 }, true)).toBe(
      'Heute ist Dienstag. Welcher Tag war vorgestern?',
    );
    expect(say('de', 'next', { month: 1, n: 1 })).toBe('Welcher Monat kommt nach dem Jänner?');
    expect(say('de', 'seasonNext', { season: 'autumn' })).toBe(
      'Welche Jahreszeit kommt nach dem Herbst?',
    );
    expect(say('de', 'nth', { nth: 3 })).toBe('Welcher ist der 3. Monat im Jahr?');
    expect(say('es', 'door', { date: march })).toBe('¡Busca la puerta del 17 de marzo!');
    expect(say('es', 'nthDay', { weekday: 3, nth: 3 })).toBe('¡Busca el tercer miércoles del mes!');
    expect(say('fr', 'sleeps', { date: march, to: first })).toBe(
      'Du 17 mars au 1er avril\u00a0: combien de dodos\u00a0?',
    );
    expect(say('fr', 'nthDay', { weekday: 1, nth: 1 })).toMatch(/^Trouve le 1er lundi du mois/);
    expect(placeName('fr', 'd2027-3-17')).toBe('mercredi 17 mars');
    expect(placeName('de', 'd2027-3-17')).toBe('Mittwoch, 17. März');
    expect(cardText('en', 'sleeps', 'n1')).toBe('1 sleep');
    expect(cardText('de', 'long', 'n28')).toBe('28 oder 29 Tage');
    expect(cardText('es', 'place', 'p3')).toBe('el tercer mes');
  });

  it('writes weekdays and months small in Spanish and French', () => {
    for (const locale of ['es', 'fr'] as const)
      for (const task of some.slice(0, 400)) {
        const text = question(locale, task);
        // Only the first letter of a sentence is a capital.
        expect(text.replace(/(^|[.!?:]\s+|[¿¡])\p{Lu}/gu, ''), text).not.toMatch(/\p{Lu}/u);
      }
  });

  it('says after every miss what was there and where to look, and never the answer', () => {
    // Collected first and asserted once: a hundred thousand lines are too many for `expect`.
    const bad: string[] = [];
    for (const locale of locales)
      for (const task of some.slice(0, 98 * 12)) {
        const answers = task.right
          .map((answer) => cardText(locale, task.kind, answer).replaceAll('.', '\\.'))
          .join('|');
        const told = new RegExp(`(?<![\\p{L}\\d])(${answers})(?![\\p{L}\\d])`, 'u');
        for (const picked of choices(task)) {
          if (task.right.includes(picked)) continue;
          for (const slips of [1, 2]) {
            const lines = hintFor(locale, task, picked, slips);
            const hint = lines.join(' ');
            if (lines.length < (task.tap === 'cards' ? 1 : 2) || NONE.test(hint) || told.test(hint))
              bad.push(`${locale} ${task.kind} ${picked}: ${hint}`);
          }
        }
      }
    expect(bad.slice(0, 5)).toEqual([]);
  });

  it('names what a card stands for', () => {
    const texts = (task: Task) => task.cards.map((card) => cardText('en', task.kind, card));
    for (const task of some.filter(({ tap }) => tap === 'cards')) {
      expect(new Set(texts(task)).size).toBe(task.cards.length);
      for (const card of task.cards) expect(meaningOf(card)).toBeTruthy();
    }
    expect(calendarText('en', 'points')).toBe('Points');
  });
});
