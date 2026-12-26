import { levelsFrom } from '../../core/level-cards';

// The level list is in the start bundle, for the catalog. What is on the pages of every level is in
// `popup-stages.ts`, which loads with the game.

/** The game's levels in the catalog, in the order they are played. */
export const popupLevels = levelsFrom(
  'popup',
  'popup-book',
  [
    [
      'popupWriteTopic',
      [
        [1, '▢▢▢'],
        [2, '▢▢▢▢ + ABC'],
      ],
    ],
    ['popupPlaceTopic', [[15, '🐸 ? 🐶 ?']]],
    ['popupWriteTopic', [[16, 'B▢N▢N▢']]],
    [
      'popupCrossTopic',
      [
        [3, '▢▢▢ ╋ ▢▢▢'],
        [4, '3 × ▢▢▢'],
      ],
    ],
    ['popupWriteTopic', [[5, 'B? D? P?']]],
    [
      'popupMendTopic',
      [
        [17, 'BCA → ABC'],
        [6, 'ABX'],
      ],
    ],
    ['popupCrossTopic', [[7, '2 × ▢▢▢ + ?']]],
    ['popupReadTopic', [[19, 'XABCZ 🔍']]],
    ['popupPlaceTopic', [[8, 'ABC → ▢▢▢']]],
    [
      'popupWriteTopic',
      [
        [18, 'AB + CD + EF'],
        [9, '▢▢▢▢▢▢▢▢'],
      ],
    ],
    ['popupCrossTopic', [[10, '4 × ▢▢▢']]],
    [
      'popupReadTopic',
      [
        [20, '“… …” → ▢▢▢'],
        [11, '“…” → ▢▢▢'],
      ],
    ],
    ['popupPlaceTopic', [[12, '5 × ABC → ▢']]],
    ['popupMendTopic', [[13, 'ABX ╋ XBC']]],
    ['popupReadTopic', [[14, '▢ ? ABX → ▢']]],
  ],
  () => ['spelling'],
);
export const TOTAL_STAGES = popupLevels.length;
