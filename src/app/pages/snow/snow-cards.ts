import { levelsFrom } from '../../core/level-cards';

/** The levels of Snow Dogs in the catalog. What happens in them is in `snow-stages.ts`. */
export const snowLevels = levelsFrom(
  'snow',
  'snow-dogs',
  [
    [
      'snowReadTopic',
      [
        [1, 'C 2'],
        [2, '? ?'],
        [3, 'G 5'],
        [15, '→ 2 ↑ 3'],
      ],
    ],
    [
      'snowNoseTopic',
      [
        [4, '↗ ↙'],
        [5, '8 × 8'],
        [16, '3 … 2 … 1'],
      ],
    ],
    [
      'snowSearchTopic',
      [
        [6, '5 × 5'],
        [7, '6 × 6'],
        [17, '🌲 🌲'],
        [8, '7 × 7'],
        [9, '8 × 8'],
        [18, '0 3 1 2'],
      ],
    ],
    [
      'snowFoxTopic',
      [
        [10, '7 : 0'],
        [11, '11 : 0'],
        [20, '6 : 5'],
      ],
    ],
    [
      'snowPointTopic',
      [
        [12, '(3 | 4)'],
        [13, '(0 | 7)'],
        [14, '(? | ?)'],
        [19, '2 ↔ 2'],
      ],
    ],
  ],
  () => ['coordinates'],
);
export const TOTAL_STAGES = snowLevels.length;
