import { levelsFrom } from '../../core/level-cards';

/** The levels of the Penguin Ferry in the catalog. */
export const ferryLevels = levelsFrom(
  'ferry',
  'penguin-ferry',
  [
    [
      'ferryFullTopic',
      [
        [1, '17 = 3 · 5 + 2'],
        [2, '38 = 3 · 10 + 8'],
        [3, '23 = 5 · 4 + 3'],
        [4, '58 = 7 · 8 + 2'],
      ],
    ],
    [
      'ferryHomeTopic',
      [
        [5, '17 → 4 · 5'],
        [6, '20 = 3 · 6 + 2'],
      ],
    ],
    [
      'ferryShareTopic',
      [
        [7, '14 = 3 · 4 + 2'],
        [8, '33 = 6 · 5 + 3'],
      ],
    ],
    [
      'ferryRightTopic',
      [
        [9, '18 = 3 · 6 + 0'],
        [10, '26 = 4 · 6 + 2'],
        [11, '4 · 6 + 3 = 27'],
      ],
    ],
    [
      'ferryFleetTopic',
      [
        [12, '13 = 5 + 2 + 2 + 2 + 2'],
        [13, '23 = 9 + 7 + 7'],
        [14, '50 = 5 · 9 + 5'],
      ],
    ],
  ],
  () => ['remainder'],
);
export const TOTAL_STAGES = ferryLevels.length;
