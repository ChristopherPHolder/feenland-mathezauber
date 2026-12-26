import { levelsFrom } from '../../core/level-cards';

/** The levels of the Deep Dive in the catalog. */
export const diveLevels = levelsFrom(
  'dive',
  'deep-dive',
  [
    [
      'diveFirstTopic',
      [
        [1, '300 … ? … 400', 'exact'],
        [2, '340 m', 'exact'],
        [3, '231 = 100 + 100 + 10 + 10 + 10 + 1', 'exact'],
      ],
    ],
    [
      'diveDeepTopic',
      [
        [4, '3000 … ? … 4000', 'exact'],
        [5, '3400 m', 'exact'],
        [6, '3000 + 40 + 5 = 3045', 'exact'],
        [7, '2310 = 1000 + 1000 + 300 + 10', 'exact'],
        [8, '1900 = 2000 − 100', 'exact'],
      ],
    ],
    [
      'diveNearTopic',
      [
        [9, '3400 ≈ 3000', 'about'],
        [10, '3470 ≈ 3500', 'about'],
        [11, '3476 ≈ 3480 · 3500 · 3000', 'about'],
      ],
    ],
    [
      'diveOrderTopic',
      [
        [12, '980 < 2300 < 4100', 'exact'],
        [13, '4079 < 4097 < 4709', 'exact'],
      ],
    ],
    [
      'diveGuessTopic',
      [
        [14, '0 … 700? … 1000', 'about'],
        [15, '0 … 3900? … 10000', 'about'],
        [16, '0 … 10000', 'about'],
      ],
    ],
  ],
  (skill) => ['large-numbers', skill],
);
export const TOTAL_STAGES = diveLevels.length;
