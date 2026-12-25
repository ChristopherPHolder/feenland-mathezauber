import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. The rules of every house are in
// `awake-stages.ts`, which loads with the game.

type Skill = 'logic' | 'compare-numbers' | 'place-value' | 'times-tables';
const CARDS: readonly (readonly [group: MessageKey, example: string, skill: Skill])[] = [
  ['awakeLookTopic', '👑 ? ✓', 'logic'],
  ['awakeLookTopic', '👓 ? ✗', 'logic'],
  ['awakeLookTopic', '👑 👓 🐻', 'logic'],
  ['awakeCleverTopic', '12 → 6 → 3', 'logic'],
  ['awakeCleverTopic', '16 → 8 → 4', 'logic'],
  ['awakeCleverTopic', '20 → 10 → 5', 'logic'],
  ['awakeNumberTopic', '? > 10', 'compare-numbers'],
  ['awakeNumberTopic', '? > 30', 'place-value'],
  ['awakeNumberTopic', '3 · 6 · 9 ?', 'times-tables'],
  ['awakeHalfTopic', '1 … 20', 'compare-numbers'],
  ['awakeHalfTopic', '1 … 50', 'compare-numbers'],
  ['awakeHalfTopic', '1 … 100', 'compare-numbers'],
  ['awakeRaceTopic', '16 → 1', 'logic'],
  ['awakeRaceTopic', '20 → 1', 'logic'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const awakeLevels: readonly Level[] = CARDS.map(([group, example, skill], index) => ({
  id: `awake-${index + 1}`,
  title: `awake${index + 1}` as MessageKey,
  description: `awake${index + 1}Help` as MessageKey,
  skills: [skill],
  format: 'who-is-awake',
  group,
  example,
}));
