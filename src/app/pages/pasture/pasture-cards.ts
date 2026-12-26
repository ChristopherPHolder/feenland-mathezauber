import { levelsFrom } from '../../core/level-cards';

/** The levels of the Dragon Meadows in the catalog. */
export const pastureLevels = levelsFrom(
  'pasture',
  'dragon-meadows',
  [
    [
      'pastureLayTopic',
      [
        [1, '▦▦▦', 'area'],
        [2, '3 · 4 = 12', 'area'],
        [3, '12 = ? · ?', 'area'],
        [15, '4 | 4', 'area'],
        [4, '4 · 3 − 1 = 11', 'area'],
        [16, '4 + ½ + ½ = 5', 'area'],
      ],
    ],
    [
      'pastureFenceTopic',
      [
        [5, '1 + 3 + 1 + 3 = 8', 'perimeter'],
        [6, '8 − 5 = 3', 'perimeter'],
        [7, '3 + 4 + 3 + 4 = 14', 'perimeter'],
        [17, '2 + 4 + 2 = 8', 'perimeter'],
      ],
    ],
    [
      'pastureTwoTopic',
      [
        [8, '12 → 14, 16, 26', 'area-perimeter'],
        [9, '12 → 5, 8, 9', 'area-perimeter'],
        [10, '12 > 8, 14 < 18', 'area-perimeter'],
        [18, '2 · 3 → 4 · 6', 'area-perimeter'],
      ],
    ],
    [
      'pastureMasterTopic',
      [
        [11, '3 · 4 + 2 · 2 = 16', 'area-perimeter'],
        [12, '5 · 2 + 3 · 2 = 16', 'area'],
        [19, '20 = 5 · ?', 'area-perimeter'],
        [13, '9 → 12', 'area-perimeter'],
        [20, '12 → 9', 'area-perimeter'],
        [14, '12 → 18', 'area-perimeter'],
      ],
    ],
  ],
  (skill) => [skill],
);
export const TOTAL_STAGES = pastureLevels.length;
