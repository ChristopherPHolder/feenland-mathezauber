import { levelsFrom } from '../../core/level-cards';

// The level list is in the start bundle, for the catalog. The rules of every wash are in
// `wash-stages.ts`, which loads with the game.
export const washLevels = levelsFrom(
  'wash',
  'washing-day',
  [
    [
      'washRowTopic',
      [
        [1, '3 4 5', 'number-line'],
        [2, '6 7 8 9', 'number-line'],
        [15, '⚃ 5 ⚅', 'number-line'],
        [3, '14 15 16', 'number-line'],
      ],
    ],
    [
      'washSetTopic',
      [
        [4, '7 7 7'],
        [16, '7 = 4 + 3 = 5 + 2', 'addition'],
        [5, '4 5 6 · 8 8 8'],
      ],
    ],
    [
      'washRehangTopic',
      [
        [6, '5 → 5 5 5'],
        [7, '2 3 4 | 5 6 7'],
        [17, '4 ★ 6'],
        [8, '12 → 12 12 12'],
        [18, '29 30 31 ❄'],
      ],
    ],
    [
      'washStepTopic',
      [
        [9, '4 6 8', 'skip-counting'],
        [10, '15 20 25', 'skip-counting'],
        [11, '12 16 20', 'skip-counting'],
        [19, '4 6 8 · 10 15 20', 'skip-counting'],
      ],
    ],
    [
      'washBigTopic',
      [
        [12, '4 → 5 → 6'],
        [20, '7 7 7 · 2 3 4 5'],
        [13, '9 → 10 → 11'],
        [14, '21 28 35', 'skip-counting'],
      ],
    ],
  ],
  (skill) => (skill === 'addition' ? [skill, 'to-20'] : [skill || 'patterns']),
);
export const TOTAL_STAGES = washLevels.length;
