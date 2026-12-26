import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. What there is to do in every level is in
// `volt-stages.ts`, which loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['voltWireTopic', '🔋 ➰ 💡'],
  ['voltGapTopic', '🔑 🥄 = ?'],
  ['voltWireTopic', '🔋 🎚️ 💡'],
  ['voltThinkTopic', '💡 = ?'],
  ['voltThinkTopic', '🔋 ⚡ 🔍'],
  ['voltGapTopic', '🪙 🪶 = ?'],
  ['voltWireTopic', '💡 + 💡'],
  ['voltThinkTopic', '🎚️ 🎚️ → 💡'],
  ['voltThinkTopic', '💡 ✖ = ?'],
  ['voltGapTopic', '🧶 🔩 = ?'],
  ['voltWireTopic', '🎚️ 💡 🎚️ 💡'],
  ['voltThinkTopic', 'A? B? C?'],
  ['voltThinkTopic', '🎚️🎚️🎚️🎚️'],
  ['voltWireTopic', '🔋 💡 🔑 🎚️'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const voltLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `volt-${index + 1}`,
  title: `volt${index + 1}` as MessageKey,
  description: `volt${index + 1}Help` as MessageKey,
  skills: ['electricity'],
  format: 'dark-dollhouse',
  group,
  example,
}));
