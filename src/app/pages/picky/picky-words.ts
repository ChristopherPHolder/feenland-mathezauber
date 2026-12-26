import type { Locale } from '../../core/messages';
import { pickyText, type PickyMessageKey } from './picky-messages';
import { halvesOf, type Rule, type Taste } from './picky-things';

/** What somebody may like, in words: "has wheels". */
export function tasteWords(locale: Locale, taste: Taste): string {
  const [one, other] = halvesOf(taste);
  if (one && other)
    return pickyText(locale, 'taste.either', {
      one: tasteWords(locale, one),
      other: tasteWords(locale, other),
    });
  const [kind, what = ''] = taste.split(':') as [string, string?];
  if (kind === 'letter') return pickyText(locale, 'taste.letter', { l: what });
  if (kind === 'long') return pickyText(locale, 'taste.long', { n: what });
  return pickyText(locale, `taste.${taste}` as PickyMessageKey);
}
export const ruleWords = (locale: Locale, rule: Rule): string =>
  rule.map((taste) => tasteWords(locale, taste)).join(' + ');

/** The signs on a card: one for each kind, and what is between two of them. */
export const signsOf = (rule: Rule): readonly Taste[] =>
  rule.flatMap((taste): readonly Taste[] => {
    const halves = halvesOf(taste);
    return halves.length ? halves : [taste];
  });
export const joinOf = (rule: Rule): 'and' | 'or' | null =>
  rule.length > 1 ? 'and' : signsOf(rule).length > 1 ? 'or' : null;
