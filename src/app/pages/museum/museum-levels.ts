import { levelsFrom } from '../../core/level-cards';

// The level list is in the start download, for the catalog. What there is to do in every level is in
// `museum-stages.ts`, which loads with the game.

/** The game's levels in the catalog, in the order they are played. */
export const museumLevels = levelsFrom(
  'museum',
  'time-museum',
  [
    [
      'museumRowTopic',
      [
        [1, '🦖 🏰 📱'],
        [15, '🥇 🥈 🥉'],
      ],
    ],
    ['museumWhoTopic', [[2, '🛡️ → ?']]],
    ['museumOddTopic', [[3, '🏰 📺 ?']]],
    ['museumRowTopic', [[4, '⛵ 🚂 🚀']]],
    ['museumClueTopic', [[16, '📜 → 💻']]],
    ['museumSortTopic', [[5, '🚂 ⇄ 🏰']]],
    ['museumWhoTopic', [[6, '🧸 📜 🛡️']]],
    ['museumClueTopic', [[17, '⛏️ 🏺 🦴']]],
    ['museumRowTopic', [[7, '📻 ☎️ 💡']]],
    ['museumOddTopic', [[8, '🥔 🏰 ?']]],
    ['museumRowTopic', [[9, '🎁 1783']]],
    ['museumClueTopic', [[18, '1700 🎈 1800']]],
    ['museumSortTopic', [[10, '⇄ ⇄']]],
    ['museumRowTopic', [[11, '🏺 🦖 ⛵']]],
    ['museumWhoTopic', [[12, '1930 · 1960']]],
    ['museumClueTopic', [[20, '🧳 📷 📻']]],
    ['museumOddTopic', [[13, '🔍 🔍']]],
    ['museumClueTopic', [[19, '🏰 < ? < 🚂']]],
    ['museumSortTopic', [[14, '🏛️ 🎉']]],
  ],
  () => ['history'],
);
export const TOTAL_STAGES = museumLevels.length;
