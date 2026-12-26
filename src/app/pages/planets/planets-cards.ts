import { levelsFrom } from '../../core/level-cards';

/** The levels of The Runaway Planets in the catalog. What happens in them is in `planets-stages.ts`. */
export const planetsLevels = levelsFrom(
  'planets',
  'runaway-planets',
  [
    [
      'planetsPathTopic',
      [
        [1, '☀️ 1 2 3 4'],
        [2, '☀️ 1 … 6'],
        [3, '☀️ 1 … 8'],
      ],
    ],
    [
      'planetsAllTopic',
      [
        [4, '☀️ 1 ? 3 ?'],
        [5, '☀️ ? ? ? …'],
        [16, '☀️ 1 5 3 4 2'],
        [6, '☀️ 1 … 8'],
        [15, '☀️ ☁️ ☁️ ☁️'],
      ],
    ],
    [
      'planetsSizeTopic',
      [
        [7, '● ⬤'],
        [8, '☀️ > ⬤ > ●'],
        [9, '· • ● ⬤'],
        [17, '· • ● ⬤ → ○ ○'],
      ],
    ],
    [
      'planetsFlightTopic',
      [
        [10, '🚀 🔥 🏠'],
        [11, '🚀 🌋 💍'],
        [12, '🚀 3.'],
        [18, '🚀 > ● + < ☀️'],
      ],
    ],
    [
      'planetsTourTopic',
      [
        [13, '🚀 → →'],
        [19, '🚀 → ⛽ →'],
        [14, '🚀 ⛽'],
        [20, '☀️ ☁️ ○ 🚀'],
      ],
    ],
  ],
  () => ['planets'],
);
export const TOTAL_STAGES = planetsLevels.length;
