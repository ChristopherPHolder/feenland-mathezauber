import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { TOTAL_STAGES } from './robots-levels';
import { type RobotsMessageKey, robotsTranslations } from './robots-messages';
import { ROBOTS } from './robots-looks';
import { PARTS } from './robots-parts';

const LOCALES = Object.keys(robotsTranslations) as Locale[];

describe('the words of The Sleepy Robots', () => {
  it('has the same slots in every language', () => {
    const slots = (text: string) => new Set([...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot));
    for (const locale of LOCALES)
      for (const [key, text] of Object.entries(robotsTranslations[locale])) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(robotsTranslations.en[key as RobotsMessageKey]),
        );
      }
  });

  it('gives every level a tip and a robot with a name and something to tell', () => {
    expect(new Set(ROBOTS.map(({ name }) => name)).size).toBe(TOTAL_STAGES);
    for (const locale of LOCALES) {
      const all = robotsTranslations[locale] as Readonly<Record<string, string>>;
      for (const part of ['tip', 'tells']) {
        const some = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`${part}${n + 1}`]);
        expect(new Set(some).size, `${locale} ${part}`).toBe(TOTAL_STAGES);
        expect(some).not.toContain(undefined);
      }
      // Every robot tells something about itself, by name.
      ROBOTS.forEach(({ name }, n) => expect(all[`tells${n + 1}`]).toContain(name));
      expect(new Set(PARTS.map((part) => all[`part.${part}`])).size).toBe(PARTS.length);
    }
  });
});
