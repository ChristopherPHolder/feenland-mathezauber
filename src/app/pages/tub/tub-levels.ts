import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. What the rounds of every level are like
// is in `tub-stages.ts`, which loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['tubFloatTopic', '🪵 🪨 ?'],
  ['tubFloatTopic', '🥄 = 🥄 ?'],
  ['tubFloatTopic', '🦀 🔑'],
  ['tubFloatTopic', '🎃 🍇 ?'],
  ['tubFloatTopic', '🐭 🦀 ?'],
  ['tubRiseTopic', '💧 ↑'],
  ['tubRiseTopic', '💧 ↑ ↑'],
  ['tubRiseTopic', '3 kg ? 8 kg'],
  ['tubRiseTopic', '💧 + 3'],
  ['tubRaftTopic', '🐱 ⛵ 🐱'],
  ['tubRaftTopic', '🐷 ⛵ 🐭'],
  ['tubRaftTopic', '🐭 🦔 ⛵'],
  ['tubRaftTopic', '🐭 🐱 🐷 ⛵'],
  ['tubRaftTopic', '🛁 🦆'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const tubLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `tub-${index + 1}`,
  title: `tub${index + 1}` as MessageKey,
  description: `tub${index + 1}Help` as MessageKey,
  skills: ['floating'],
  format: 'bathtub',
  group,
  example,
}));
