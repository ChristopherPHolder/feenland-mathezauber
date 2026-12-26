import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { TOTAL_STAGES } from './xray-levels';
import { type XrayMessageKey, xrayTranslations } from './xray-messages';
import { BONES, ORGANS, PATIENTS } from './xray-parts';
import { PART_SETS, SAME, SAME_LIMBS, SIDED, WAYS } from './xray-stages';
import { askSide, PART_WORDS, PATIENT_NAMES } from './xray-words';

const LOCALES = Object.keys(xrayTranslations) as Locale[];

describe('the words of The X-ray Clinic', () => {
  it('has the same slots in every language', () => {
    const slots = (text: string) => new Set([...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot));
    for (const locale of LOCALES)
      for (const [key, text] of Object.entries(xrayTranslations[locale])) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(xrayTranslations.en[key as XrayMessageKey]),
        );
      }
  });

  it('gives every level a tip and a photo with something to say', () => {
    for (const locale of LOCALES) {
      const all = xrayTranslations[locale] as Readonly<Record<string, string>>;
      for (const part of ['tip', 'tells']) {
        const some = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`${part}${n + 1}`]);
        expect(new Set(some).size, `${locale} ${part}`).toBe(TOTAL_STAGES);
        expect(some).not.toContain(undefined);
      }
    }
  });

  it('has a name for every patient and every part, and says where each part is', () => {
    for (const locale of LOCALES) {
      const words = PART_WORDS[locale];
      expect(new Set(PATIENTS.map((id) => PATIENT_NAMES[locale][id][0])).size).toBe(
        PATIENTS.length,
      );
      for (const id of [...BONES, ...ORGANS]) {
        const { name, the, where } = words[id];
        for (const text of [name, the, where]) expect(text?.trim(), `${locale} ${id}`).toBeTruthy();
      }
    }
  });

  it('asks what a part does without saying its name', () => {
    for (const locale of LOCALES)
      for (const [, part] of [...PART_SETS.boneJobs, ...PART_SETS.organJobs]) {
        const { name, does } = PART_WORDS[locale][part];
        expect(does, `${locale} ${part}`).toBeTruthy();
        expect(does!.toLowerCase(), `${locale} ${part}`).not.toContain(name.toLowerCase());
      }
  });

  it('asks for every side in words of its own', () => {
    for (const locale of LOCALES) {
      const all = SIDED.flatMap((part) => [askSide(locale, part, 'left'), askSide(locale, part, 'right')]); // prettier-ignore
      expect(new Set(all).size, locale).toBe(SIDED.length * 2);
    }
  });

  it('helps with the place, and never with the name', () => {
    const asked = new Set([...Object.values(PART_SETS).flat().map(([, part]) => part), ...[...SAME, ...SAME_LIMBS].map(([, part]) => part), ...WAYS.food, ...WAYS.air]); // prettier-ignore
    for (const locale of LOCALES)
      for (const part of asked) {
        const { name, where } = PART_WORDS[locale][part];
        expect(where.toLowerCase(), `${locale} ${part}`).not.toContain(name.toLowerCase());
      }
  });
});
