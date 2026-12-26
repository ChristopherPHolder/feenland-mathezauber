import { levelsFrom } from '../../core/level-cards';

/** The levels of The Meerkat Dig in the catalog. The walls are in `dig-stages.ts`. */
export const digLevels = levelsFrom(
  'dig',
  'meerkat-dig',
  [
    [
      'digOneTopic',
      [
        [1, '4 × 4'],
        [2, '5 × 5'],
        [3, '5 × 5'],
      ],
    ],
    [
      'digSureTopic',
      [
        [4, '6 × 6'],
        [5, '6 × 6'],
      ],
    ],
    [
      'digTwoTopic',
      [
        [6, '2 1'],
        [7, '1 1 1'],
        [8, '2 1 2'],
      ],
    ],
    [
      'digColorTopic',
      [
        [15, '🟥 2 🟨 3'],
        [16, '7 × 7'],
      ],
    ],
    [
      'digBigTopic',
      [
        [9, '7 × 7'],
        [10, '7 × 7'],
        [11, '8 × 8'],
      ],
    ],
    [
      'digLostTopic',
      [
        [12, '3 ?'],
        [13, '? 2 ?'],
        [18, '? + 🟦'],
        [14, '? ? ?'],
      ],
    ],
    [
      'digMasterTopic',
      [
        [17, '⑤'],
        [19, '◧ ◨'],
        [20, '⑤ ? + 🟦'],
      ],
    ],
  ],
  () => ['deduction'],
);
export const TOTAL_STAGES = digLevels.length;
