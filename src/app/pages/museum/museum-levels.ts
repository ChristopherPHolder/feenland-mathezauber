import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. What there is to do in every level is in
// `museum-stages.ts`, which loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['museumRowTopic', '🦖 🏰 📱'],
  ['museumWhoTopic', '🛡️ → ?'],
  ['museumOddTopic', '🏰 📺 ?'],
  ['museumRowTopic', '⛵ 🚂 🚀'],
  ['museumSortTopic', '🚂 ⇄ 🏰'],
  ['museumWhoTopic', '🧸 📜 🛡️'],
  ['museumRowTopic', '📻 ☎️ 💡'],
  ['museumOddTopic', '🥔 🏰 ?'],
  ['museumRowTopic', '🎁 1783'],
  ['museumSortTopic', '⇄ ⇄'],
  ['museumRowTopic', '🏺 🦖 ⛵'],
  ['museumWhoTopic', '1930 · 1960'],
  ['museumOddTopic', '🔍 🔍'],
  ['museumSortTopic', '🏛️ 🎉'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const museumLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `museum-${index + 1}`,
  title: `museum${index + 1}` as MessageKey,
  description: `museum${index + 1}Help` as MessageKey,
  skills: ['history'],
  format: 'time-museum',
  group,
  example,
}));
