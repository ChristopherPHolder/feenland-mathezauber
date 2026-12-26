import { levelsFrom } from '../../core/level-cards';

// The level list is in the start download, for the catalog. Who comes in every level is in
// `xray-stages.ts`, which loads with the game.

/** The game's levels in the catalog, in the order they are played. */
export const xrayLevels = levelsFrom(
  'xray',
  'xray-clinic',
  [
    [
      'xraySwallowTopic',
      [
        [1, '🐶 ?'],
        [2, '🍎 + ?'],
        [15, '🎺 = ?'],
      ],
    ],
    [
      'xrayBonesTopic',
      [
        [3, '💀 🦴'],
        [4, '🦴 ⚡'],
        [16, '🩹 🩹 ?'],
      ],
    ],
    ['xrayWhoTopic', [[5, '🐘 🐍 🐟']]],
    ['xrayInsideTopic', [[6, '🧠 🫀 🫁']]],
    [
      'xrayBonesTopic',
      [
        [7, '🦵 💪'],
        [17, '🧩 🦴'],
      ],
    ],
    ['xrayWayTopic', [[8, '🍎 → ? → ?']]],
    ['xrayInsideTopic', [[9, '🧠 = ?']]],
    ['xrayWhoTopic', [[10, '🐱 🐶 🐰']]],
    ['xrayBonesTopic', [[18, '👈 ? 👉']]],
    ['xrayWayTopic', [[11, '🍎 💨']]],
    [
      'xrayBonesTopic',
      [
        [12, '🦒 🦇 🐧'],
        [19, '💪 = 🦜 ?'],
        [13, '🦴 = ?'],
      ],
    ],
    [
      'xrayInsideTopic',
      [
        [20, '🔦 ✖ 🫀 ?'],
        [14, '🦴 🧠 🍎'],
      ],
    ],
  ],
  () => ['body'],
);
export const TOTAL_STAGES = xrayLevels.length;
