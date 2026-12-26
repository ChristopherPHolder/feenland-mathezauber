import { levelsFrom } from '../../core/level-cards';

/** The levels of The Butterfly Ball in the catalog. What happens in them is in `ball-stages.ts`. */
export const ballLevels = levelsFrom(
  'ball',
  'butterfly-ball',
  [
    [
      'ballThirdTopic',
      [
        [1, '● ● + ?'],
        [2, '● ■ + ?'],
        [3, '●● ■■ + ?'],
        [15, '● + ? ?'],
        [16, '● ● ■ ↔ ?'],
      ],
    ],
    [
      'ballFindTopic',
      [
        [4, '3 / 5'],
        [5, '3 / 6'],
        [6, '3 / 8'],
        [17, '3 / 8 ☾'],
      ],
    ],
    [
      'ballClearTopic',
      [
        [7, '9 → 0'],
        [8, '9 → 6 → 3 → 0'],
        [9, '6 × 3'],
        [18, '3 + 3 + 3 = 9'],
      ],
    ],
    [
      'ballNoxTopic',
      [
        [10, '4 : 3'],
        [11, '5 : 4'],
        [19, '2 + 2 + 1'],
      ],
    ],
    [
      'ballMasterTopic',
      [
        [12, '●● ■■ + ?'],
        [13, '3 / 0 ?'],
        [14, '5 × 3'],
        [20, '? ? ?'],
      ],
    ],
  ],
  () => ['features'],
);
export const TOTAL_STAGES = ballLevels.length;
