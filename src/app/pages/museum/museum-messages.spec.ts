import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { askText, helpText, missText } from './museum-ask';
import { choices, startPlay } from './museum-game';
import { TOTAL_STAGES } from './museum-levels';
import { type MuseumMessageKey, museumTranslations } from './museum-messages';
import { museumStages } from './museum-stages';

const LOCALES = Object.keys(museumTranslations) as Locale[];

describe('the words of The Time Museum', () => {
  it('has the same slots in every language', () => {
    const slots = (text: string) => new Set([...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot));
    for (const locale of LOCALES)
      for (const [key, text] of Object.entries(museumTranslations[locale])) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(museumTranslations.en[key as MuseumMessageKey]),
        );
      }
  });

  it('gives every level a tip and a bone with something to say', () => {
    for (const locale of LOCALES) {
      const all = museumTranslations[locale] as Readonly<Record<string, string>>;
      for (const part of ['tip', 'tells', 'bone']) {
        const some = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`${part}${n + 1}`]);
        expect(new Set(some).size, `${locale} ${part}`).toBe(TOTAL_STAGES);
        expect(some).not.toContain(undefined);
      }
    }
  });

  it('asks, answers and helps in every hall without an empty slot', () => {
    for (const locale of LOCALES)
      for (const { halls } of museumStages)
        for (const task of halls(() => 0.4)) {
          const play = startPlay(task);
          const all = [
            askText(locale, play, String),
            helpText(locale, play),
            ...Array.from({ length: choices(play) }, (_, n) => missText(locale, play, n)),
          ];
          for (const text of all) expect(text, locale).not.toMatch(/[{}]|undefined/);
        }
  });
});
