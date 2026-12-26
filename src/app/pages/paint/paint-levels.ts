import { levelsFrom } from '../../core/level-cards';

// The level list is in the start bundle, for the catalog. What the towns of every level are like is
// in `paint-stages.ts`, which loads with the game.

/** The game's levels in the catalog. */
export const paintLevels = levelsFrom(
  'paint',
  'wet-paint',
  [
    [
      'paintAllTopic',
      [
        [1, '🖌️ 🛣️'],
        [2, '🛣️ 🚧'],
        [3, '🏠 🔄 🏠'],
        [15, '🛣️ 🛣️ ⭐'],
      ],
    ],
    [
      'paintStartTopic',
      [
        [4, '📍 ?'],
        [5, '🏠 ✏️'],
        [16, '📍 ? 🏁'],
        [6, '🏙️ 🌈'],
      ],
    ],
    [
      'paintRulesTopic',
      [
        [7, '➡️ ➡️'],
        [17, '🔴 🔷 🔴 🔷'],
        [8, '🪣 4'],
        [18, '🔑 🚧'],
        [9, '🚚 🚚'],
        [13, '🪣 ➡️'],
      ],
    ],
    [
      'paintPlanTopic',
      [
        [10, '🛣️ + 1'],
        [11, '🛣️ − 1'],
        [12, '🏝️ 🌉 🏝️'],
        [19, '🏘️ 🌊 🏘️'],
        [20, '🛣️ × 2'],
        [14, '👑 🌈'],
      ],
    ],
  ],
  () => ['networks'],
);
export const TOTAL_STAGES = paintLevels.length;
