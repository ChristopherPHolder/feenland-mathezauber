import { levelsFrom } from '../../core/level-cards';

// The level list is in the start download, for the catalog. The libraries are in `maze-stages.ts`,
// which loads with the game.

/** The game's levels in the catalog, in the order they are played. */
export const mazeLevels = levelsFrom(
  'maze',
  'wandering-library',
  [
    [
      'mazeRoundTopic',
      [
        [1, '⇄'],
        [2, '⇄ ⇅'],
        [3, '⇄ ⇄ ⇅ ⇅'],
        [15, '→ 📗📙'],
        [4, '⇄ + ⇅'],
        [5, '⇄ ↑ ⇅'],
        [16, '🐈 ⇄ ⇅'],
      ],
    ],
    [
      'mazeLooseTopic',
      [
        [6, '╋ →'],
        [7, '↻ ┗ →'],
        [17, '🕳️ → 🕳️'],
        [8, '↻ ┗ + ↻ ┃'],
      ],
    ],
    [
      'mazeTourTopic',
      [
        [9, '① ② ③ ④ ⑤'],
        [10, '① ② ③ ④ ↻'],
        [19, '📗📙📘 ?'],
      ],
    ],
    [
      'mazeMatchTopic',
      [
        [11, '1 : 1'],
        [12, '2 : 2'],
        [18, '→ 📙 + 📘'],
        [13, '3 : 3'],
        [20, '📙 ?'],
        [14, '7 × 7'],
      ],
    ],
  ],
  () => ['foresight'],
);
export const TOTAL_STAGES = mazeLevels.length;
