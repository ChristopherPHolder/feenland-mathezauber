import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { seeded } from '../../core/random';
import {
  checkHours,
  checkMinutes,
  lengthChoices,
  lengthParts,
  lengthWords,
  NAMED_LENGTHS,
  randomLength,
} from './clock-lengths';

const locales: readonly Locale[] = ['en', 'de', 'es', 'fr'];

describe('how long something lasts', () => {
  it('splits minutes into hours and minutes', () => {
    expect(lengthParts(90)).toEqual({ hours: 1, minutes: 30 });
    expect(lengthParts(120)).toEqual({ hours: 2, minutes: 0 });
    expect(lengthParts(45)).toEqual({ hours: 0, minutes: 45 });
  });

  it('has a name for every quarter up to two hours, each its own, in every language', () => {
    for (const locale of locales) {
      const names = NAMED_LENGTHS.map((length) => lengthWords(locale, length));
      expect(new Set(names).size).toBe(NAMED_LENGTHS.length);
      expect(names).not.toContain('');
    }
    expect(lengthWords('en', 75)).toBe('an hour and a quarter');
    expect(lengthWords('de', 90)).toBe('eineinhalb Stunden');
    expect(lengthWords('es', 45)).toBe('tres cuartos de hora');
    expect(lengthWords('fr', 90)).toBe('une heure et demie');
    expect(lengthWords('en', 80)).toBe('');
  });

  it('offers three different names, the right one among them', () => {
    for (const length of NAMED_LENGTHS)
      for (let seed = 1; seed <= 20; seed++) {
        const choices = lengthChoices(length, seeded(seed));
        expect(new Set(choices).size).toBe(3);
        expect(choices).toContain(length);
        for (const choice of choices) expect(lengthWords('en', choice)).not.toBe('');
      }
  });

  it('knows an hour taken for 100 minutes, both ways', () => {
    expect(checkMinutes(80, 80)).toBe('right');
    expect(checkMinutes(80, 120)).toBe('hundred');
    expect(checkMinutes(80, 70)).toBe('off');
    expect(checkHours(125, 2, 5)).toBe('right');
    expect(checkHours(125, 1, 25)).toBe('hundred');
    // It is the same length, but nobody says "one hour and 65 minutes".
    expect(checkHours(125, 1, 65)).toBe('off');
    expect(checkHours(120, 2, 0)).toBe('right');
  });

  it('asks for minutes only where some are left over the hour', () => {
    for (let seed = 1; seed <= 200; seed++) {
      expect(randomLength('minutes', seeded(seed)) % 60).not.toBe(0);
      expect(randomLength('hours', seeded(seed))).toBeGreaterThan(60);
      expect(NAMED_LENGTHS).toContain(randomLength('words', seeded(seed)));
      expect(randomLength('set', seeded(seed)) % 15).toBe(0);
    }
  });
});
