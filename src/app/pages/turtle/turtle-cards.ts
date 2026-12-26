import { levelsFrom } from '../../core/level-cards';

/** The levels of Turtle Land in the catalog. The shells are in `turtle-stages.ts`. */
export const turtleLevels = levelsFrom(
  'turtle',
  'turtle-land',
  [
    [
      'turtleGrowTopic',
      [
        [1, '4 + 6 = 10', 'add'],
        [2, '3 + 5 + 6', 'add'],
        [3, '2 + 4 + 5 + 3', 'add'],
        [15, '8 + 10 = 18', 'add'],
      ],
    ],
    [
      'turtleHouseTopic',
      [
        [4, '5 × 2 = 10'],
        [5, '6 × 3 = 18'],
        [16, '5 × 3 = 15'],
        [6, '8 × 3 = 24'],
      ],
    ],
    [
      'turtleWildTopic',
      [
        [7, '? × ? = 18'],
        [8, '? × ? = 20'],
        [17, '🌈 × ? = 21'],
        [9, '? × ? = 32'],
      ],
    ],
    [
      'turtleWishTopic',
      [
        [10, '18 + 6 + 10'],
        [18, '12 + 8 + 10'],
        [11, '7 × 3 + 10'],
        [20, '35 + 10 + 10'],
      ],
    ],
    [
      'turtleRivalTopic',
      [
        [12, '14 > 12'],
        [13, '27 > 24'],
        [19, '33 > 30'],
        [14, '45 > 41'],
      ],
    ],
  ],
  (skill) => ['land-tiles', skill || 'times'],
);
export const TOTAL_STAGES = turtleLevels.length;
