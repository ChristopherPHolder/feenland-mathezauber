import { levelsFrom } from '../../core/level-cards';

/** The levels of Pack My Suitcase in the catalog. */
export const suitcaseLevels = levelsFrom(
  'suitcase',
  'suitcase',
  [
    [
      'suitcaseFirst',
      [
        [1, '1 → 4'],
        [2, '2 → 5'],
        [3, '2 → 6'],
      ],
    ],
    [
      'suitcaseTwins',
      [
        [4, '2 → 5'],
        [5, '3 → 6'],
        [19, '✓ ✓ ?', 'rest'],
      ],
    ],
    [
      'suitcaseBack',
      [
        [6, '4 → 1', 'back'],
        [7, '5 → 1', 'back'],
      ],
    ],
    [
      'suitcaseLong',
      [
        [8, '3 → 7'],
        [9, '4 → 8'],
        [10, '3 → …'],
      ],
    ],
    [
      'suitcaseTricky',
      [
        [11, '2 → 8'],
        [12, '1 ⇄ 7', 'either'],
        [13, '4 → 7'],
        [20, '1 2 3 → 2 1 3'],
        [14, '7 → 1', 'back'],
      ],
    ],
    [
      'suitcaseMaster',
      [
        [15, '3 → 6'],
        [16, '1 ⇄ 9', 'either'],
        [17, '4 → 7'],
        [18, '1 ⇄ …', 'either'],
      ],
    ],
  ],
  (way) => [
    'memory',
    ...(way === 'back' || way === 'rest' ? [] : ['memory-order']),
    ...(way === 'back' || way === 'either' ? ['memory-backwards'] : []),
  ],
);
export const TOTAL_STAGES = suitcaseLevels.length;
