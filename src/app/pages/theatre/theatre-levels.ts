import type { Level, Translate } from '../../core/catalog';
import { levelsFrom } from '../../core/level-cards';

/**
 * The levels of the Story Theatre in the catalog. Their stories and numbers are in
 * `theatre-rounds.ts`, so the first bundle does not carry them.
 */
export const theatreLevels: readonly Level[] = levelsFrom(
  'theatre',
  'theatre',
  [
    [
      'theatreAway',
      [
        [1, '6 + 3'],
        [2, '9 − 4'],
        [3, '13 − 5'],
        [4, '5 + 3'],
      ],
    ],
    [
      'theatreCompare',
      [
        [5, '8 − 5'],
        [6, '15 − 6'],
        [15, '12 − 5 → ?'],
        [7, '64 − 20'],
      ],
    ],
    [
      'theatreGroups',
      [
        [8, '3 × 4'],
        [9, '12 ÷ 3'],
        [10, '3 × 5'],
        [16, '4 → 3 × 4'],
        [17, '14 ÷ 4'],
      ],
    ],
    [
      'theatreBig',
      [
        [11, '9 + 4 − 3'],
        [19, '? → ? → ?'],
        [20, '3 × 4 + 5'],
        [12, '11 − 4'],
        [18, '8 + ?'],
        [13, '4 × 3'],
        [14, '★ ★ ★'],
      ],
    ],
  ],
  () => ['word-problems'],
).map((level) => ({
  ...level,
  example: (t: Translate) =>
    (level.example as string).replace('×', t('theatreTimes')).replace('÷', t('divide')),
}));
export const TOTAL_STAGES = theatreLevels.length;
