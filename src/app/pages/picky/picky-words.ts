import type { Locale } from '../../core/messages';
import { pickyText, type PickyMessageKey } from './picky-messages';
import type { Rule, Taste } from './picky-things';

/** What somebody may like, in words: "has wheels". */
export const tasteWords = (locale: Locale, taste: Taste): string =>
  taste.startsWith('letter:')
    ? pickyText(locale, 'taste.letter', { l: taste.slice(7) })
    : pickyText(locale, `taste.${taste}` as PickyMessageKey);
export const ruleWords = (locale: Locale, rule: Rule): string =>
  rule.map((taste) => tasteWords(locale, taste)).join(' + ');
