import type { Locale } from '../../core/messages';
import { farmText, type FarmMessageKey } from './farm-messages';
import { type Beast, BEASTS, GOODS, type Pile } from './farm-rules';

type Counted = readonly (readonly [word: string, count: number])[];
/** "3 eggs and one bottle of milk". */
function listOf(locale: Locale, things: Counted): string {
  const words = things
    .filter(([, count]) => count)
    .map(([word, count]) => farmText(locale, (count === 1 ? `${word}1` : `${word}s`) as FarmMessageKey, { n: count })); // prettier-ignore
  const last = words.pop();
  if (!last) return farmText(locale, 'nothing');
  return words.length ? farmText(locale, 'and', { a: words.join(', '), b: last }) : last;
}
export const pileText = (locale: Locale, pile: Pile): string =>
  listOf(locale, GOODS.map((good, k) => [good, pile[k]!])); // prettier-ignore
export const herdText = (locale: Locale, herd: readonly Beast[]): string =>
  listOf(locale, BEASTS.map((beast) => [beast, herd.filter((one) => one === beast).length])); // prettier-ignore
