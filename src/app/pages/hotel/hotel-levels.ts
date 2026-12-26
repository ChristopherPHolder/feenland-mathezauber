import { levelsFrom } from '../../core/level-cards';

// The level list is in the start bundle, for the catalog. What the letters of every level are like is
// in `hotel-stages.ts`, which loads with the game.

/** The game's levels in the catalog, in the order they are played. */
export const hotelLevels = levelsFrom(
  'hotel',
  'ghost-hotel',
  [
    [
      'hotelWishTopic',
      [
        [1, '🧸 → 🛏️'],
        [2, '🔴 🔵 📕'],
        [3, '🛏️ 🎩 🪑'],
      ],
    ],
    [
      'hotelCloseTopic',
      [
        [4, '⬅️ 🛏️ ➡️'],
        [16, '🎩 🛋️ ⚽'],
        [5, '🔴 ✗ 🔵 ✓'],
        [17, '🔴 ✗ 🔵 ✗'],
        [6, '⚽ = 🔴'],
        [15, '🔑 = 💡'],
      ],
    ],
    [
      'hotelRiddleTopic',
      [
        [7, '📖 ?'],
        [18, '✒️ ⚫ ?'],
        [8, '🔴 🔴 🔴'],
        [9, '✉️ 💬'],
      ],
    ],
    [
      'hotelFixTopic',
      [
        [10, '🔍 1'],
        [19, '🎩 ⇄ ⚽'],
      ],
    ],
    ['hotelCloseTopic', [[11, '🛏️ ? ✓ : ✗']]],
    ['hotelFixTopic', [[12, '🔍 2']]],
    ['hotelRiddleTopic', [[13, '🕷️ 😱']]],
    ['hotelCloseTopic', [[20, '✉️ ↩️']]],
    ['hotelFixTopic', [[14, '👑 ✉️']]],
  ],
  () => ['reading'],
);
export const TOTAL_STAGES = hotelLevels.length;
