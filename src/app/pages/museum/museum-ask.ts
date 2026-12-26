import type { Locale } from '../../core/messages';
import { clueOf, nameOf, whenOf } from './museum-facts';
import { current, type MuseumPlay } from './museum-game';
import { museumText, type MuseumMessageKey } from './museum-messages';
import { KID_YEARS, yearOf } from './museum-things';

/** Writes a big number the way the language does. */
export type Format = (n: number) => string;
export const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** What the child is asked in this hall; the game and its films say the same. */
export function askText(locale: Locale, play: MuseumPlay, format: Format): string {
  const { task } = play;
  const say = (key: MuseumMessageKey, values = {}) => museumText(locale, key, values);
  const thing = current(play);
  const name = thing ? nameOf(locale, thing) : '';
  switch (task.kind) {
    case 'gap':
      return task.years ? say('askYears', { when: whenOf(locale, thing!, format) }) : say('askGap', { name }); // prettier-ignore
    case 'whose':
      return say('askWhose', { name });
    case 'first':
      return say('askFirst', { name });
    case 'odd': {
      const n = task.odd.length - play.found.length;
      const time = say(task.person);
      return n > 1 ? say('askOddTwo', { time, n }) : say('askOdd', { time });
    }
    case 'sort': {
      // Two in each other's place: that is all that is wrong.
      const swapped = task.row.length === 4;
      return say(swapped ? 'askSortOne' : 'askSort');
    }
  }
}
/** What is said after a wrong answer. It never says which way to go. */
export function missText(locale: Locale, play: MuseumPlay, n: number): string {
  const { task } = play;
  const say = (key: MuseumMessageKey, values = {}) => museumText(locale, key, values);
  const thing = current(play);
  switch (task.kind) {
    case 'gap':
      return task.years ? say('missYears') : say('missGap', { clue: clueOf(locale, thing!) });
    case 'whose':
      return say('missWhose', { clue: clueOf(locale, thing!) });
    case 'first': {
      const year = KID_YEARS[n]!;
      return year < yearOf(thing!) ? say('missEarly', { year }) : say('missLate');
    }
    case 'odd':
      return say('missOdd', { name: capital(nameOf(locale, task.things[n]!)) });
    case 'sort':
      return say('missSort');
  }
}
export function helpText(locale: Locale, play: MuseumPlay): string {
  const { task } = play;
  const thing = current(play);
  if (task.kind === 'gap' && task.years) return museumText(locale, 'helpYears');
  if (thing && task.kind !== 'first') return clueOf(locale, thing);
  return museumText(locale, task.kind === 'first' ? 'helpFirst' : task.kind === 'odd' ? 'helpOdd' : 'helpSort'); // prettier-ignore
}
