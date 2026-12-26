import { levelsFrom } from '../../core/level-cards';

// The level list is in the start bundle, for the catalog. What the rounds of every level are like
// is in `tub-stages.ts`, which loads with the game.

/** The game's levels in the catalog, in the order they are played. */
export const tubLevels = levelsFrom(
  'tub',
  'bathtub',
  [
    [
      'tubFloatTopic',
      [
        [1, '🪵 🪨 ?'],
        [2, '🥄 = 🥄 ?'],
        [3, '🦀 🔑'],
        [4, '🎃 🍇 ?'],
        [15, '🍲 🍾 ?'],
        [5, '🐭 🦀 ?'],
        [16, '🧂 🥚 ↑'],
      ],
    ],
    [
      'tubRiseTopic',
      [
        [6, '💧 ↑'],
        [7, '💧 ↑ ↑'],
        [8, '3 kg ? 8 kg'],
        [9, '💧 + 3'],
        [17, '🪵 🪵 = 💧 ↑'],
        [18, '🚢 2 kg + 5 kg'],
      ],
    ],
    [
      'tubRaftTopic',
      [
        [10, '🐱 ⛵ 🐱'],
        [11, '🐷 ⛵ 🐭'],
        [19, '🐭 🦔 🐱 🐷 ?'],
        [12, '🐭 🦔 ⛵'],
        [13, '🐭 🐱 🐷 ⛵'],
        [20, '🐭 ⛵ ↔'],
        [14, '🛁 🦆'],
      ],
    ],
  ],
  () => ['floating'],
);
export const TOTAL_STAGES = tubLevels.length;
