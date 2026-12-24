import type { Level, Translate } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';
import { sum, sumKey, type Sum } from './theatre-sums';

/** The film a level shows on its card and behind "?". */
export type DemoKind =
  | 'together'
  | 'away'
  | 'before'
  | 'compare'
  | 'groups'
  | 'share'
  | 'two'
  | 'make';

/**
 * What the catalog knows about a level. Its stories and their numbers are in
 * `theatre-rounds.ts`, so the first bundle does not carry them.
 */
export interface TheatreCard {
  readonly group: MessageKey;
  readonly example: Sum | null;
  readonly demo: DemoKind;
  readonly masteryStars?: 3;
}

export const THEATRE_CARDS: readonly TheatreCard[] = [
  { group: 'theatreAway', example: sum(6, '+', 3), demo: 'together' },
  { group: 'theatreAway', example: sum(9, '−', 4), demo: 'away' },
  { group: 'theatreAway', example: sum(13, '−', 5), demo: 'away' },
  { group: 'theatreAway', example: sum(5, '+', 3), demo: 'before' },
  { group: 'theatreCompare', example: sum(8, '−', 5), demo: 'compare' },
  { group: 'theatreCompare', example: sum(15, '−', 6), demo: 'compare' },
  { group: 'theatreCompare', example: sum(64, '−', 20), demo: 'compare' },
  { group: 'theatreGroups', example: sum(3, '×', 4), demo: 'groups' },
  { group: 'theatreGroups', example: sum(12, '÷', 3), demo: 'share' },
  { group: 'theatreGroups', example: sum(3, '×', 5), demo: 'groups' },
  { group: 'theatreBig', example: { nums: [9, 4, 3], ops: ['+', '−'] }, demo: 'two' },
  { group: 'theatreBig', example: sum(11, '−', 4), demo: 'away' },
  { group: 'theatreBig', example: sum(4, '×', 3), demo: 'make' },
  { group: 'theatreBig', example: null, demo: 'two', masteryStars: 3 },
];

export const TOTAL_STAGES = THEATRE_CARDS.length;

const exampleOf = ({ example }: TheatreCard) => {
  if (!example) return '★ ★ ★';
  const key = sumKey(example);
  return /[×÷]/.test(key)
    ? (t: Translate) => key.replace('×', t('theatreTimes')).replace('÷', t('divide'))
    : key;
};

export const theatreLevels: readonly Level[] = THEATRE_CARDS.map((card, index) => ({
  id: `theatre-${index + 1}`,
  example: exampleOf(card),
  title: `theatre${index + 1}` as MessageKey,
  description: `theatre${index + 1}Help` as MessageKey,
  skills: ['word-problems', card.demo],
  format: 'theatre',
  group: card.group,
}));
