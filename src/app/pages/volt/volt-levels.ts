import { levelsFrom } from '../../core/level-cards';

// The level list is in the start download, for the catalog. What there is to do in every level is in
// `volt-stages.ts`, which loads with the game.

/** The game's levels in the catalog, in the order they are played. */
export const voltLevels = levelsFrom(
  'volt',
  'dark-dollhouse',
  [
    ['voltWireTopic', [[1, '🔋 ➰ 💡']]],
    ['voltGapTopic', [[2, '🔑 🥄 = ?']]],
    ['voltWireTopic', [[3, '🔋 🎚️ 💡']]],
    [
      'voltThinkTopic',
      [
        [4, '💡 = ?'],
        [5, '🔋 ⚡ 🔍'],
        [15, '🔋 🔥 ➰'],
      ],
    ],
    ['voltGapTopic', [[6, '🪙 🪶 = ?']]],
    [
      'voltWireTopic',
      [
        [7, '💡 + 💡'],
        [16, '🔋 🌀 ↻ ↺'],
      ],
    ],
    [
      'voltThinkTopic',
      [
        [8, '🎚️ 🎚️ → 💡'],
        [9, '💡 ✖ = ?'],
        [17, '💡 > 💡 ?'],
      ],
    ],
    ['voltGapTopic', [[10, '🧶 🔩 = ?']]],
    [
      'voltWireTopic',
      [
        [11, '🎚️ 💡 🎚️ 💡'],
        [18, '🎚️ 🪜 🎚️'],
      ],
    ],
    ['voltThinkTopic', [[12, 'A? B? C?']]],
    ['voltWireTopic', [[19, '🌙 💡 🎚️']]],
    [
      'voltThinkTopic',
      [
        [13, '🎚️🎚️🎚️🎚️'],
        [20, '🧱 ? 💡'],
      ],
    ],
    ['voltWireTopic', [[14, '🔋 💡 🔑 🎚️']]],
  ],
  () => ['electricity'],
);
export const TOTAL_STAGES = voltLevels.length;
