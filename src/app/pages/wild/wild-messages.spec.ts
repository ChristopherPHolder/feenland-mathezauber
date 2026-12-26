import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { FOOD, KINDS } from './wild-kinds';
import { TOTAL_STAGES } from './wild-levels';
import { wildText, type WildMessageKey, wildTranslations } from './wild-messages';
import { foodName, KIND_WORDS } from './wild-words';

const LOCALES = Object.keys(wildTranslations) as Locale[];

describe('the words of The Little Wilderness', () => {
  it('has the same slots in every language', () => {
    // All of a kind can be said with or without the article, as a language likes it.
    const slots = (text: string) =>
      new Set([...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot.replace('many', 'them')));
    for (const locale of LOCALES)
      for (const [key, text] of Object.entries(wildTranslations[locale])) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(wildTranslations.en[key as WildMessageKey]),
        );
      }
  });

  it('gives every level a tip and a photo with something to say', () => {
    for (const locale of LOCALES) {
      const all = wildTranslations[locale] as Readonly<Record<string, string>>;
      for (const part of ['tip', 'tells']) {
        const some = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`${part}${n + 1}`]);
        expect(new Set(some).size, `${locale} ${part}`).toBe(TOTAL_STAGES);
        expect(some).not.toContain(undefined);
      }
    }
  });

  it('has a name of its own for every plant and animal', () => {
    for (const locale of LOCALES) {
      const words = KIND_WORDS[locale];
      expect(new Set(KINDS.map((kind) => words[kind].name)).size, locale).toBe(KINDS.length);
      for (const kind of KINDS)
        for (const text of [
          words[kind].the,
          words[kind].many,
          words[kind].them,
          foodName(words[kind]),
        ])
          // prettier-ignore
          expect(text.trim(), `${locale} ${kind}`).toBeTruthy();
    }
  });

  it('begins every sentence with a capital letter, and leaves no gap open', () => {
    for (const locale of LOCALES)
      for (const kind of KINDS) {
        const { the, them, many } = KIND_WORDS[locale][kind];
        const [food] = FOOD[kind] ?? [];
        const eats = food ? foodName(KIND_WORDS[locale][food]) : them;
        const values = { the, them, many, food: eats, who: the, n: 2 };
        for (const key of [
          'askOne',
          'askNext',
          'askHungry',
          'askMore',
          'nextEats',
          'missHungry1',
          'missEmpty',
          'missStill',
          'rightHungry',
          'helpLook',
        ] as const) {
          const text = wildText(locale, key, values);
          expect(text, `${locale} ${key} ${kind}`).not.toMatch(/[{}]/);
          for (const [, start] of text.matchAll(/(?:^|[!?.] )[¡¿]?(\p{L})/gu))
            expect(start, text).toBe(start!.toUpperCase());
        }
      }
  });

  it('has no capital letter in the middle of a sentence, except in German', () => {
    for (const locale of ['en', 'es', 'fr'] as const)
      for (const kind of KINDS) {
        const { the, many, them } = KIND_WORDS[locale][kind];
        for (const text of [the, many, them])
          expect(text.replace('Bassan', ''), `${locale} ${kind}`).not.toMatch(/\p{Lu}/u);
      }
    expect(wildText('fr', 'askHungryMass', KIND_WORDS.fr.grass as never)).toContain('plus d’herbe');
    expect(wildText('es', 'askHungryMass', KIND_WORDS.es.clover as never)).toContain('hay trébol');
  });

  it('elides in French, as it is spoken', () => {
    const say = (food: string) => wildText('fr', 'missNotEaten', { them: 'les renards', food });
    expect(say('écureuils')).not.toContain('de écureuils');
    expect(say('hérons')).not.toContain('d’hérons');
  });
});
