import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. What happens in every level is in
// `nuts-stages.ts`, which loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['nutsCatchTopic', '↙ ↘ ?'],
  ['nutsCatchTopic', '↘ ✕ ↘'],
  ['nutsLeadTopic', '↘ ↙'],
  ['nutsLeadTopic', '↘ ↘ ↙'],
  ['nutsLeadTopic', '↙ ✕ ↙'],
  ['nutsSwitchTopic', '↙ → ↘'],
  ['nutsSwitchTopic', '↙ ↘ ↙ ?'],
  ['nutsSwitchTopic', '1 2 3 4 5'],
  ['nutsSortTopic', '↙ | ↘'],
  ['nutsSortTopic', '↙ | ↓ | ↘'],
  ['nutsSortTopic', '6 → 3'],
  ['nutsShareTopic', '8 = 4 + ?'],
  ['nutsShareTopic', '4 | 2 | 2'],
  ['nutsShareTopic', '1 | 4 | 3'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const nutsLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `nuts-${index + 1}`,
  title: `nuts${index + 1}` as MessageKey,
  description: `nuts${index + 1}Help` as MessageKey,
  skills: ['machines'],
  format: 'nut-machine',
  group,
  example,
}));
