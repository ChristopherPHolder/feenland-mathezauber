import { levelsFrom } from '../../core/level-cards';

/** The levels of the Hundred Garden in the catalog. */
export const gardenLevels = levelsFrom(
  'garden',
  'garden',
  [
    [
      'gardenNeighbours',
      [
        [1, '34 · 35 · □', 'rows'],
        [2, '27 ↓ 37 ↓ □', 'columns'],
        [3, '45 → □ ↓ □', 'corners'],
      ],
    ],
    [
      'gardenCutOuts',
      [
        [4, '□ ← 68 → □', 'cross'],
        [5, '62 ↓ □ → □', 'pieces'],
        [6, '39 · 40 ↓ □', 'rim'],
      ],
    ],
    [
      'gardenBigPieces',
      [
        [7, '62 ↘ 73 ↘ □', 'slants'],
        [16, '34 · · □', 'gaps'],
        [8, '□ □ 44 □ □ □', 'big'],
      ],
    ],
    [
      'gardenWays',
      [
        [9, '32 → → ↓ □', 'ways'],
        [10, '71 ↑ ↑ → → → □', 'longWays'],
        [17, '□ → ↓ ↓ 57', 'back'],
      ],
    ],
    [
      'gardenWhole',
      [
        [11, '47 = ?', 'find'],
        [12, '74 ↑ ↑ ↑ ?', 'riddles'],
        [18, '34 + 25', 'sums'],
        [13, '□ 44 □ · → ↓ · ?', 'master'],
      ],
    ],
    [
      'gardenFamilies',
      [
        [14, '7 · 17 · 27 · □', 'families'],
        [19, '12 · 16 · 20 · □', 'trails'],
        [15, '16 · 25 · 34 · □', 'secrets'],
        [20, '□7 > 40', 'twoRules'],
      ],
    ],
  ],
  (skill) => ['hundred-square', skill],
);
