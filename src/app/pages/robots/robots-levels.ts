import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. What happens in every level is in
// `robots-stages.ts`, which loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['robotsFitTopic', '🧩 2'],
  ['robotsFitTopic', '🧩 3'],
  ['robotsFitTopic', '🧩 4'],
  ['robotsTurnTopic', '⟳ 2'],
  ['robotsTurnTopic', '⟳ 3'],
  ['robotsTurnTopic', '⟳ 4'],
  ['robotsFlipTopic', '⇋ 2'],
  ['robotsFlipTopic', '⇋ 3'],
  ['robotsFlipTopic', '⇋ 4'],
  ['robotsBigTopic', '🧩 5'],
  ['robotsBigTopic', '🧩 6'],
  ['robotsSpareTopic', '🧩 + 1'],
  ['robotsSpareTopic', '⇋ + 1'],
  ['robotsSpareTopic', '⇋ + 2'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const robotsLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `robots-${index + 1}`,
  title: `robots${index + 1}` as MessageKey,
  description: `robots${index + 1}Help` as MessageKey,
  skills: ['fitting'],
  format: 'sleepy-robots',
  group,
  example,
}));
