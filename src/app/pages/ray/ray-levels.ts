import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. What the halls of every level are like is
// in `ray-stages.ts`, which loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['rayTurnTopic', '☀️ 🪞'],
  ['rayTurnTopic', '🪞 🪞 🐸'],
  ['rayGuessTopic', '☀️ → ?'],
  ['rayTurnTopic', '🪞 🪞 🪞'],
  ['rayTurnTopic', '💎 💎 🦜'],
  ['rayTurnTopic', '🤫 🦇'],
  ['raySetTopic', '🪞 + 1'],
  ['rayGuessTopic', '🪞 🪞 ?'],
  ['raySplitTopic', '🐸 ☀️ 🐒'],
  ['raySplitTopic', '🔴 🔵'],
  ['raySplitTopic', '☀️ ☀️'],
  ['raySetTopic', '🪞 + 3'],
  ['raySplitTopic', '🔴 💎 🔵'],
  ['raySetTopic', '👑 ☀️'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const rayLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `ray-${index + 1}`,
  title: `ray${index + 1}` as MessageKey,
  description: `ray${index + 1}Help` as MessageKey,
  skills: ['light'],
  format: 'sunbeam-palace',
  group,
  example,
}));
