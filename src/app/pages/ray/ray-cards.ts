import { levelsFrom } from '../../core/level-cards';

/** The levels of The Sunbeam Palace in the catalog. What their halls are like is in `ray-stages.ts`. */
export const rayLevels = levelsFrom(
  'ray',
  'sunbeam-palace',
  [
    [
      'rayTurnTopic',
      [
        [1, '☀️ 🪞'],
        [2, '🪞 🪞 🐸'],
      ],
    ],
    [
      'rayGuessTopic',
      [
        [3, '☀️ → ?'],
        [15, '☀️ 🪨 🦇'],
      ],
    ],
    [
      'rayTurnTopic',
      [
        [4, '🪞 🪞 🪞'],
        [5, '💎 💎 🦜'],
        [6, '🤫 🦇'],
        [16, '🪞 = 🪞'],
      ],
    ],
    [
      'raySetTopic',
      [
        [7, '🪞 + 1'],
        [17, '← 🪞 →'],
      ],
    ],
    [
      'rayGuessTopic',
      [
        [8, '🪞 🪞 ?'],
        [18, '? → 🐸'],
      ],
    ],
    [
      'raySplitTopic',
      [
        [9, '🐸 ☀️ 🐒'],
        [10, '🔴 🔵'],
        [19, '☀️ → 🌈'],
        [11, '☀️ ☀️'],
      ],
    ],
    ['raySetTopic', [[12, '🪞 + 3']]],
    ['raySplitTopic', [[13, '🔴 💎 🔵']]],
    [
      'raySetTopic',
      [
        [14, '👑 ☀️'],
        [20, '🌈 🪞 👑'],
      ],
    ],
  ],
  () => ['light'],
);
export const TOTAL_STAGES = rayLevels.length;
