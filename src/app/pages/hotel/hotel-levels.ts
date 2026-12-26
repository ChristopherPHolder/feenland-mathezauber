import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. What the letters of every level are like is
// in `hotel-stages.ts`, which loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['hotelWishTopic', '🧸 → 🛏️'],
  ['hotelWishTopic', '🔴 🔵 📕'],
  ['hotelWishTopic', '🛏️ 🎩 🪑'],
  ['hotelCloseTopic', '⬅️ 🛏️ ➡️'],
  ['hotelCloseTopic', '🔴 ✗ 🔵 ✓'],
  ['hotelCloseTopic', '⚽ = 🔴'],
  ['hotelRiddleTopic', '📖 ?'],
  ['hotelRiddleTopic', '🔴 🔴 🔴'],
  ['hotelRiddleTopic', '✉️ 💬'],
  ['hotelFixTopic', '🔍 1'],
  ['hotelCloseTopic', '🛏️ ? ✓ : ✗'],
  ['hotelFixTopic', '🔍 2'],
  ['hotelRiddleTopic', '🕷️ 😱'],
  ['hotelFixTopic', '👑 ✉️'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const hotelLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `hotel-${index + 1}`,
  title: `hotel${index + 1}` as MessageKey,
  description: `hotel${index + 1}Help` as MessageKey,
  skills: ['reading'],
  format: 'ghost-hotel',
  group,
  example,
}));
