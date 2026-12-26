import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. What the towns of every level are like is
// in `paint-stages.ts`, which loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['paintAllTopic', '🖌️ 🛣️'],
  ['paintAllTopic', '🛣️ 🚧'],
  ['paintAllTopic', '🏠 🔄 🏠'],
  ['paintStartTopic', '📍 ?'],
  ['paintStartTopic', '🏠 ✏️'],
  ['paintStartTopic', '🏙️ 🌈'],
  ['paintRulesTopic', '➡️ ➡️'],
  ['paintRulesTopic', '🪣 4'],
  ['paintRulesTopic', '🚚 🚚'],
  ['paintPlanTopic', '🛣️ + 1'],
  ['paintPlanTopic', '🛣️ − 1'],
  ['paintPlanTopic', '🏝️ 🌉 🏝️'],
  ['paintRulesTopic', '🪣 ➡️'],
  ['paintPlanTopic', '👑 🌈'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const paintLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `paint-${index + 1}`,
  title: `paint${index + 1}` as MessageKey,
  description: `paint${index + 1}Help` as MessageKey,
  skills: ['networks'],
  format: 'wet-paint',
  group,
  example,
}));
