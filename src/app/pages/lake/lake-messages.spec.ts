import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { type LakeMessageKey, lakeMessages, lakeText } from './lake-messages';

const LOCALES: readonly Locale[] = ['en', 'de', 'es', 'fr'];
const keys = Object.keys(lakeMessages.en) as LakeMessageKey[];
const gapsIn = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map(([, name]) => name!).sort();

describe('the texts of the Lantern Lake', () => {
  it.each(LOCALES)('%s: says everything English says, with the same gaps', (locale) => {
    expect(Object.keys(lakeMessages[locale]).sort()).toEqual([...keys].sort());
    for (const key of keys)
      expect(gapsIn(lakeMessages[locale][key]), key).toEqual(gapsIn(lakeMessages.en[key]));
  });

  it.each(LOCALES)('%s: every sentence is whole with everybody in it', (locale) => {
    for (const key of keys)
      for (const who of ['theFrog', 'theOtter', 'theOwl'] as const) {
        const name = lakeText(locale, who);
        const text = lakeText(locale, key, {
          n: 3,
          total: 11,
          name,
          who: name,
          form: lakeText(locale, 'formRow'),
        });
        expect(text, key).not.toMatch(/[{}]|undefined| {2}|^\s|\s$|^$/);
        if (locale !== 'fr' && !text.includes(' …')) expect(text, key).not.toMatch(/\s[.,!?:;]/);
        if (locale === 'fr') expect(text, key).not.toMatch(/ [?!:;]/u);
      }
  });

  it.each(LOCALES)('%s: help names a rule and never a number of this turn', (locale) => {
    for (const key of keys.filter((one) => one.startsWith('hint')))
      expect(lakeMessages[locale][key], key).not.toMatch(/\d|\{/);
  });

  it.each(LOCALES)('%s: scolds nobody, and keeps what is read in play short', (locale) => {
    for (const key of keys) {
      const text = lakeMessages[locale][key];
      expect(text, key).not.toMatch(
        /(?<!\p{L})(wrong|falsch|incorrecto|faux|erreur|error|fehler|mistake)(?!\p{L})/iu,
      );
      const words = text.split(/\s+/).filter((one) => /[\p{L}\p{N}]/u.test(one)).length;
      if (/^(pick|place|cap|goal)/.test(key)) expect(words, text).toBeLessThanOrEqual(11);
      if (/^(hint|danger|lit|wind)/.test(key)) expect(words, text).toBeLessThanOrEqual(18);
    }
  });
});
