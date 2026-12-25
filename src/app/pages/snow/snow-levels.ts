import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. What happens in every level is in
// `snow-stages.ts`, which loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['snowReadTopic', 'C 2'],
  ['snowReadTopic', '? ?'],
  ['snowReadTopic', 'G 5'],
  ['snowNoseTopic', '↗ ↙'],
  ['snowNoseTopic', '8 × 8'],
  ['snowSearchTopic', '5 × 5'],
  ['snowSearchTopic', '6 × 6'],
  ['snowSearchTopic', '7 × 7'],
  ['snowSearchTopic', '8 × 8'],
  ['snowFoxTopic', '7 : 0'],
  ['snowFoxTopic', '11 : 0'],
  ['snowPointTopic', '(3 | 4)'],
  ['snowPointTopic', '(0 | 7)'],
  ['snowPointTopic', '(? | ?)'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const snowLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `snow-${index + 1}`,
  title: `snow${index + 1}` as MessageKey,
  description: `snow${index + 1}Help` as MessageKey,
  skills: ['coordinates'],
  format: 'snow-dogs',
  group,
  example,
}));
