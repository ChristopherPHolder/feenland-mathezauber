import { levelsFrom } from '../../core/level-cards';

/** The levels of The Nut Machine in the catalog. What happens in them is in `nuts-stages.ts`. */
export const nutsLevels = levelsFrom(
  'nuts',
  'nut-machine',
  [
    [
      'nutsCatchTopic',
      [
        [1, '↙ ↘ ?'],
        [2, '↘ ✕ ↘'],
        [15, '↘ 🍄 ↙'],
      ],
    ],
    [
      'nutsLeadTopic',
      [
        [3, '↘ ↙'],
        [4, '↘ ↘ ↙'],
        [16, '↙ 🦉 ↘'],
        [5, '↙ ✕ ↙'],
        [17, '↙ ↻ ↘'],
      ],
    ],
    [
      'nutsSwitchTopic',
      [
        [6, '↙ → ↘'],
        [7, '↙ ↘ ↙ ?'],
        [18, '↙ ~ ↘'],
        [8, '1 2 3 4 5'],
      ],
    ],
    [
      'nutsSortTopic',
      [
        [9, '↙ | ↘'],
        [10, '↙ | ↓ | ↘'],
        [19, '1. 2. 3.'],
        [11, '6 → 3'],
      ],
    ],
    [
      'nutsShareTopic',
      [
        [12, '8 = 4 + ?'],
        [13, '4 | 2 | 2'],
        [20, '? → 2'],
        [14, '1 | 4 | 3'],
      ],
    ],
  ],
  () => ['machines'],
);
export const TOTAL_STAGES = nutsLevels.length;
