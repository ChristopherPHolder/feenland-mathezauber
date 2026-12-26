import { levelsFrom } from '../../core/level-cards';

// The level list is in the start bundle, for the catalog. The rules of every house are in
// `awake-stages.ts`, which loads with the game.
export const awakeLevels = levelsFrom(
  'awake',
  'who-is-awake',
  [
    [
      'awakeLookTopic',
      [
        [1, '👑 ? ✓'],
        [2, '👓 ? ✗'],
        [15, '← ? →'],
        [3, '👑 👓 🐻'],
      ],
    ],
    [
      'awakeCleverTopic',
      [
        [4, '12 → 6 → 3'],
        [5, '16 → 8 → 4'],
        [6, '20 → 10 → 5'],
        [16, '🐻 / 🦊 ?'],
      ],
    ],
    [
      'awakeNumberTopic',
      [
        [7, '? > 10', 'compare-numbers'],
        [8, '? > 30', 'place-value'],
        [17, '73: 7 > 3', 'place-value'],
        [9, '3 · 6 · 9 ?', 'times-tables'],
      ],
    ],
    [
      'awakeHalfTopic',
      [
        [10, '1 … 20', 'compare-numbers'],
        [11, '1 … 50', 'compare-numbers'],
        [12, '1 … 100', 'compare-numbers'],
        [20, '10 … 990', 'compare-numbers'],
      ],
    ],
    [
      'awakeOddTopic',
      [
        [18, '✓ = ✗'],
        [19, '? ? ? → ✉'],
      ],
    ],
    [
      'awakeRaceTopic',
      [
        [13, '16 → 1'],
        [14, '20 → 1'],
      ],
    ],
  ],
  (skill) => [skill || 'logic'],
);
export const TOTAL_STAGES = awakeLevels.length;
