import { levelsFrom } from '../../core/level-cards';

/** The levels of the Flying Carpets in the catalog. */
export const carpetLevels = levelsFrom(
  'carpet',
  'flying-carpets',
  [
    [
      'carpetFoldTopic',
      [
        [1, '7 · 4 = 5 · 4 + 2 · 4'],
        [2, '8 · 7 = 5 · 7 + 3 · 7'],
        [3, '12 · 4 = 10 · 4 + 2 · 4'],
        [4, '16 · 4 = 10 · 4 + 6 · 4'],
        [5, '14 · 6 = 10 · 6 + 4 · 6'],
      ],
    ],
    [
      'carpetCleverTopic',
      [
        [6, '15 · 6 = 10 · 6 + 5 · 6'],
        [15, '17 · 4 + 3 · 4 = 20 · 4'],
        [7, '19 · 6 = 20 · 6 − 6'],
      ],
    ],
    [
      'carpetBigTopic',
      [
        [8, '30 · 4 = 120'],
        [16, '18 · 6 = 20 · 6 − 2 · 6'],
        [17, '16 · 5 = 8 · 10'],
        [9, '34 · 5 = 30 · 5 + 4 · 5'],
        [10, '67 · 8 = 60 · 8 + 7 · 8'],
        [18, '20 · 8 − 3 · 2 = 154'],
      ],
    ],
    [
      'carpetLongTopic',
      [
        [11, '84 : 6 = 10 + 4', 'long-share'],
        [12, '96 : 4 = 20 + 4', 'long-share'],
        [19, '87 = 14 · 6 + 3', 'long-share'],
      ],
    ],
    [
      'carpetTwiceTopic',
      [
        [20, '30 · 20 = 600'],
        [13, '14 · 13 = 182'],
        [14, '39 · 7 = 40 · 7 − 7'],
      ],
    ],
  ],
  (skill) => ['partial-products', skill || 'long-times'],
);
export const TOTAL_STAGES = carpetLevels.length;
