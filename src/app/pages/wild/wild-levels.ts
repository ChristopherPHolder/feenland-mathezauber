import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. Who lives in every level is in
// `wild-stages.ts`, which loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['wildSettleTopic', '🍀 🐰'],
  ['wildChainTopic', '🌿 → 🦗 → 🐸'],
  ['wildSettleTopic', '🐰 🐰 🦊'],
  ['wildChangeTopic', '🐸 = 0 ?'],
  ['wildSettleTopic', '🐟 → 🐦'],
  ['wildChangeTopic', '🐟 + 1 ?'],
  ['wildSettleTopic', '🦁 🦓 🦓'],
  ['wildChangeTopic', '🐛 + + ?'],
  ['wildSettleTopic', '🦊 🐭 🦉'],
  ['wildChainTopic', '🌿 🦓 🐸 ?'],
  ['wildSettleTopic', '🐰 🦊 🐭'],
  ['wildChangeTopic', '🐸 − 1 + 1'],
  ['wildChangeTopic', '🐭 = 0 ?'],
  ['wildSettleTopic', '🌿 🐟 🦊'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const wildLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `wild-${index + 1}`,
  title: `wild${index + 1}` as MessageKey,
  description: `wild${index + 1}Help` as MessageKey,
  skills: ['nature'],
  format: 'wild-places',
  group,
  example,
}));
