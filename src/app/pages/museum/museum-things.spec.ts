import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { ART } from './museum-art';
import { FACTS, signOf, whenOf } from './museum-facts';
import {
  ageOf,
  firstKid,
  inOrder,
  isApart,
  MUCH_LATER,
  NOT_YET,
  older,
  PEOPLE,
  PERSON_IDS,
  THING_IDS,
  THINGS,
} from './museum-things';

const LOCALES = Object.keys(FACTS) as Locale[];

describe('the things of The Time Museum', () => {
  it('are listed from the oldest to the newest, and each has a picture', () => {
    expect(inOrder(THING_IDS)).toBe(true);
    expect(Object.keys(ART).sort()).toEqual([...THING_IDS].sort());
  });

  it('knows which of two things was there first', () => {
    expect(older('dino', 'pyramid')).toBe(true);
    expect(older('smartphone', 'phone')).toBe(false);
    expect(older('castle', 'castle')).toBe(false);
    // The arena is closer to us than to the first pyramids and the cave.
    expect(ageOf('arena')).toBe(2000);
    expect(isApart('car', 'gramophone', 1)).toBe(false);
    expect(isApart('train', 'plane', 1.3)).toBe(true);
  });

  it('gives nobody anything that was not there in their time', () => {
    for (const who of PERSON_IDS) {
      const { year, has } = PEOPLE[who];
      const age = year < 0 ? -year : 2026 - year;
      // The people of a time stand for some centuries: a helmet of 1375 belongs to the knights.
      for (const thing of has) expect(ageOf(thing), `${who} ${thing}`).toBeGreaterThan(age * 0.7);
      if (who === 'today') continue;
      for (const thing of [...NOT_YET[who], ...MUCH_LATER[who]])
        expect(ageOf(thing), `${who} ${thing}`).toBeLessThan(age);
    }
  });

  it('nothing belongs to two people', () => {
    const all = PERSON_IDS.flatMap((who) => [...PEOPLE[who].has]);
    expect(new Set(all).size).toBe(all.length);
  });

  it('finds the first child who could have had it', () => {
    expect(firstKid('phone')).toBe(1900);
    expect(firstKid('radio')).toBe(1930);
    expect(firstKid('tv')).toBe(1960);
    expect(firstKid('handheld')).toBe(1990);
    expect(firstKid('scooter')).toBe(2020);
    expect(firstKid('heli')).toBeNull();
  });

  it.each(LOCALES)('%s: every thing has a name, a clue and something to tell', (locale) => {
    const names = THING_IDS.map((id) => FACTS[locale][id][0]);
    expect(new Set(names).size).toBe(THING_IDS.length);
    for (const id of THING_IDS) {
      const [name, clue, tells] = FACTS[locale][id];
      expect(name.trim()).not.toBe('');
      // Short enough for the desk of a phone.
      expect(clue.length, `${locale} ${id}`).toBeLessThan(90);
      expect(tells.length, `${locale} ${id}`).toBeLessThan(95);
      const { year } = THINGS[id];
      // A clue never says when it was.
      expect(clue, `${locale} ${id}`).not.toContain(`${Math.abs(year)}`);
      expect(/\d/.test(whenOf(locale, id, String))).toBe(true);
    }
  });

  it('writes on the signs when it was', () => {
    const format = (n: number) => n.toLocaleString('de');
    expect(whenOf('de', 'dino', format)).toBe('vor 66 Millionen Jahren');
    expect(whenOf('de', 'pyramid', format)).toBe('vor 4.500 Jahren');
    expect(whenOf('en', 'press', format)).toBe('about 1450');
    expect(whenOf('es', 'train', format)).toBe('1825');
    // Short enough for the narrowest plinth.
    expect(whenOf('fr', 'pyramid', format)).toBe('il y a 4.500 ans');
    expect(signOf('fr', 'pyramid', format)).toBe('4.500 ans');
    expect(signOf('fr', 'press', format)).toBe('vers 1450');
    for (const locale of LOCALES)
      for (const id of THING_IDS)
        expect(signOf(locale, id, format).length, `${locale} ${id}`).toBeLessThan(25);
  });
});
