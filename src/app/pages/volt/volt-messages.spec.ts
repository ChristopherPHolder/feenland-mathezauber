import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { TOTAL_STAGES } from './volt-levels';
import { THING_NAMES, type VoltMessageKey, voltTranslations } from './volt-messages';
import { LEADS, STOPS } from './volt-things';

const LOCALES = Object.keys(voltTranslations) as Locale[];

describe('the words of The Dark Doll’s House', () => {
  it('has the same slots in every language', () => {
    const slots = (text: string) => new Set([...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot));
    for (const locale of LOCALES)
      for (const [key, text] of Object.entries(voltTranslations[locale])) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(voltTranslations.en[key as VoltMessageKey]),
        );
      }
  });

  it('gives every level a tip and a lamp with something to say', () => {
    for (const locale of LOCALES) {
      const all = voltTranslations[locale] as Readonly<Record<string, string>>;
      for (const part of ['tip', 'tells', 'lamp']) {
        const some = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`${part}${n + 1}`]);
        expect(new Set(some).size, `${locale} ${part}`).toBe(TOTAL_STAGES);
        expect(some).not.toContain(undefined);
      }
    }
  });

  it('has a name of its own for every thing', () => {
    const all = [...LEADS, ...STOPS];
    for (const locale of LOCALES)
      expect(new Set(all.map((id) => THING_NAMES[locale][id])).size, locale).toBe(all.length);
  });
});
