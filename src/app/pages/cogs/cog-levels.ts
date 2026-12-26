import { levelsFrom } from '../../core/level-cards';

// The level list is in the start download, for the catalog. What the machines of every level are
// like is in `cog-stages.ts`, which loads with the game.

/** The game's levels in the catalog, in the order they are played. */
export const cogLevels = levelsFrom(
  'cog',
  'music-box',
  [
    ['cogBuildTopic', [[1, '⚙️ + ⚙️']]],
    [
      'cogWayTopic',
      [
        [15, '⚙️ ⚙️  ⚙️ ?'],
        [2, '↻ ↺ ?'],
        [3, '↻ ↺ ↻ ?'],
      ],
    ],
    [
      'cogBuildTopic',
      [
        [4, '↻ → ↺'],
        [5, '🐻 ⚙️ 🦊'],
      ],
    ],
    ['cogWayTopic', [[16, '🐹 → ⚙️ ?']]],
    [
      'cogSpeedTopic',
      [
        [6, '🐇 ?'],
        [7, '🐇 🐌 ?'],
        [8, '⚙️ = 🐇'],
      ],
    ],
    [
      'cogWayTopic',
      [
        [9, '⚙️ ➰ ⚙️'],
        [17, '➰ ↔ ➿'],
      ],
    ],
    [
      'cogBuildTopic',
      [
        [10, '➰ ↺'],
        [11, '⚙️ ⚙️ ⚙️ ✋'],
        [13, '↺ 🐌'],
      ],
    ],
    [
      'cogSpeedTopic',
      [
        [12, '1 × ⚙️ = ?'],
        [18, '⚙️ = 3 ×'],
        [19, '⚙️ ⬆ 🐇 ?'],
        [20, '2 × 2 = ?'],
      ],
    ],
    ['cogBuildTopic', [[14, '🎵 ⚙️']]],
  ],
  () => ['gears'],
);
export const TOTAL_STAGES = cogLevels.length;
