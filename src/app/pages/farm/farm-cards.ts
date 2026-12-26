import { levelsFrom } from '../../core/level-cards';

/** The levels of The Growing Farm in the catalog. The farms are in `farm-stages.ts`. */
export const farmLevels = levelsFrom(
  'farm',
  'growing-farm',
  [
    [
      'farmHenTopic',
      [
        [1, '🐔 → 🥚'],
        [2, '🐔 🐔 → 🥚'],
        [3, '3 🥚 = 🐔'],
        [15, '🐤 🌙 🌙 → 🐔'],
        [4, '🐔 / 🦆'],
      ],
    ],
    [
      'farmChainTopic',
      [
        [5, '🥚 → 🐮 → 🥛'],
        [6, '🥚 + 🥛'],
        [16, '🚚 + 🚚'],
        [7, '🥚 → 🥛 → 🧶'],
        [8, '🚚 🚚 🚚'],
      ],
    ],
    [
      'farmRoomTopic',
      [
        [9, '🐔 🐔 🦆 🦆'],
        [18, '🐔 ↔ 🦆'],
        [10, '🥚 + 🥛'],
        [17, '4 + 2 + 2'],
        [11, '🥚 + 🥛 + 🧶'],
      ],
    ],
    [
      'farmFoxTopic',
      [
        [12, '3 🚚'],
        [13, '🥚 / 🥛'],
        [19, '4 + 2'],
        [14, '🥚 / 🥛 / 🧶'],
        [20, '4 🚚'],
      ],
    ],
  ],
  () => ['investing'],
);
export const TOTAL_STAGES = farmLevels.length;
