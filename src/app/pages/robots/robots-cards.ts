import { levelsFrom } from '../../core/level-cards';

/** The levels of The Sleepy Robots in the catalog. The robots are in `robots-stages.ts`. */
export const robotsLevels = levelsFrom(
  'robots',
  'sleepy-robots',
  [
    [
      'robotsFitTopic',
      [
        [1, '🧩 2'],
        [2, '🧩 3'],
        [3, '🧩 4'],
      ],
    ],
    [
      'robotsTurnTopic',
      [
        [4, '⟳ 2'],
        [5, '⟳ 3'],
        [15, '⟳ 🔩'],
        [6, '⟳ 4'],
      ],
    ],
    [
      'robotsFlipTopic',
      [
        [7, '⇋ 2'],
        [8, '⇋ 3'],
        [9, '⇋ 4'],
      ],
    ],
    [
      'robotsSpecialTopic',
      [
        [17, '▣ ▣'],
        [18, '▣ ← 🧩'],
        [16, '🧩 | 🧩'],
      ],
    ],
    [
      'robotsBigTopic',
      [
        [10, '🧩 5'],
        [11, '🧩 6'],
      ],
    ],
    [
      'robotsSpareTopic',
      [
        [12, '🧩 + 1'],
        [13, '⇋ + 1'],
        [19, '▣ ▣ + 1'],
      ],
    ],
    [
      'robotsMasterTopic',
      [
        [14, '⇋ + 2'],
        [20, '🧩 7'],
      ],
    ],
  ],
  () => ['fitting'],
);
export const TOTAL_STAGES = robotsLevels.length;
