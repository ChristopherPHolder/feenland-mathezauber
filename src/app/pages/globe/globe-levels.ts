import { levelsFrom } from '../../core/level-cards';

// The level list is in the start bundle, for the catalog. What happens in every level is in
// `globe-stages.ts`, which loads with the game.

/** The game's levels in the catalog, in the order they are played. */
export const globeLevels = levelsFrom(
  'globe',
  'around-the-world',
  [
    [
      'globeTurnTopic',
      [
        [1, '🌍 🦁'],
        [2, '🌍 ⬆ ⬇'],
      ],
    ],
    [
      'globeAreaTopic',
      [
        [3, '🌍 Aa'],
        [4, '🌍 ?'],
        [5, '🌊 ?'],
        [16, '🧩 ?'],
      ],
    ],
    [
      'globeAnimalTopic',
      [
        [6, '🦒 🏠?'],
        [15, '🐧 🏜 ?!'],
        [7, '🦙 🏠?'],
      ],
    ],
    [
      'globeCompassTopic',
      [
        [8, '🧭'],
        [17, 'G 2 → ?'],
        [9, '🗼 ?'],
        [18, '🧳 📡'],
        [10, '🗺 ?'],
      ],
    ],
    [
      'globeEuropeTopic',
      [
        [11, '🇪🇺 ?'],
        [19, '🇪🇸 → 🇫🇷 → 🇩🇪'],
        [12, '🏛 ?'],
        [13, '🏳 ?'],
      ],
    ],
    [
      'globeTourTopic',
      [
        [14, '1 → 2 → 3'],
        [20, '📦 1 → 2'],
      ],
    ],
  ],
  () => ['geography'],
);
export const TOTAL_STAGES = globeLevels.length;
