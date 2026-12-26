import { levelsFrom } from '../../core/level-cards';

/** The levels of The Picky Monsters in the catalog. What happens in them is in `picky-stages.ts`. */
export const pickyLevels = levelsFrom(
  'picky',
  'picky-monsters',
  [
    [
      'pickyEaterTopic',
      [
        [1, '✓ ✓ ✗ → ?'],
        [2, '✓ ✗ ✓ → ?'],
        [3, '✓ ✓ ✗ ✗ → ?'],
        [15, '✓ ✓ ✓ ✗ → ≠ ?'],
      ],
    ],
    [
      'pickyLookTopic',
      [
        [4, '✓ ✓ ✓ ✗ → ?'],
        [5, '✓ ✗ ✗ ✓ → ?'],
        [16, '✓✓✓ ✗✗✗ → 1'],
      ],
    ],
    [
      'pickyBitesTopic',
      [
        [6, '3 ? 2 ✓✗'],
        [7, '4 ? 2 ✓✗'],
        [8, '6 ? 3 ✓✗'],
        [17, 'A + B ? 3 ✓✗'],
      ],
    ],
    [
      'pickyTwoTopic',
      [
        [9, 'A ∩ B'],
        [10, 'A ∩ B'],
        [18, 'A | B | C'],
        [11, 'A ∩ B'],
      ],
    ],
    [
      'pickyFeastTopic',
      [
        [12, '● + ■'],
        [19, '● / ■'],
        [13, 'A … ?'],
        [20, '_ _ _ _ _'],
        [14, '? ? ? ?'],
      ],
    ],
  ],
  () => ['rules'],
);
export const TOTAL_STAGES = pickyLevels.length;
