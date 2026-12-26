import { levelsFrom } from '../../core/level-cards';

/** The levels of Caterpillar Jam in the catalog. The leaves are in `jam-stages.ts`. */
export const jamLevels = levelsFrom(
  'jam',
  'caterpillar-jam',
  [
    [
      'jamRoomTopic',
      [
        [1, '→ ❀'],
        [2, '↓ → ❀'],
        [15, '↕ ↔ → ❀'],
        [3, '↓ ← → ❀'],
      ],
    ],
    [
      'jamLongTopic',
      [
        [4, '↓ ↓ → ❀'],
        [5, '← ↓ ↓ → ❀'],
        [16, '↓ ↓ ↓ ↓ → ❀'],
        [6, '← ↑ → ↓ ❀'],
      ],
    ],
    [
      'jamDewTopic',
      [
        [7, '● ↓ → ❀'],
        [8, '● ← ↓ → ❀'],
        [9, '● ● ↑ ← ❀'],
      ],
    ],
    [
      'jamBerryTopic',
      [
        [17, '← ♥ → ❀'],
        [18, '● ← ♥ → ❀'],
      ],
    ],
    [
      'jamTwoTopic',
      [
        [10, '→ ❀ ↑ ❀'],
        [11, '↓ → ❀ ↑ ❀'],
        [12, '← ↓ → ❀ ❀'],
      ],
    ],
    [
      'jamFriendsTopic',
      [
        [19, '↓↓ → ❀'],
        [20, '↓↓ ↕ ↔ → ❀'],
      ],
    ],
    [
      'jamKnotTopic',
      [
        [13, '↑ → ↓ ← ❀'],
        [14, '↻ ↑ → ↓ ❀'],
      ],
    ],
  ],
  () => ['logic'],
);
export const TOTAL_STAGES = jamLevels.length;
