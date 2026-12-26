import { levelsFrom } from '../../core/level-cards';

/** The levels of The Little Wilderness in the catalog. Who lives in each is in `wild-stages.ts`. */
export const wildLevels = levelsFrom(
  'wild',
  'wild-places',
  [
    ['wildSettleTopic', [[1, '🍀 🐰']]],
    ['wildChainTopic', [[2, '🌿 → 🦗 → 🐸']]],
    ['wildSettleTopic', [[3, '🐰 🐰 🦊']]],
    ['wildChangeTopic', [[4, '🐸 = 0 ?']]],
    ['wildChainTopic', [[15, '🌿 → ? → 🐸']]],
    ['wildSettleTopic', [[5, '🐟 → 🐦']]],
    ['wildChangeTopic', [[6, '🐟 + 1 ?']]],
    ['wildSettleTopic', [[7, '🦁 🦓 🦓']]],
    ['wildChangeTopic', [[8, '🐛 + + ?']]],
    [
      'wildSettleTopic',
      [
        [16, '🍀 < ? < 🦊'],
        [9, '🦊 🐭 🦉'],
      ],
    ],
    ['wildChainTopic', [[10, '🌿 🦓 🐸 ?']]],
    ['wildChangeTopic', [[19, '🦔 ❄️ ?']]],
    ['wildSettleTopic', [[11, '🐰 🦊 🐭']]],
    [
      'wildChangeTopic',
      [
        [12, '🐸 − 1 + 1'],
        [17, '🦊 + 🦊'],
        [13, '🐭 = 0 ?'],
      ],
    ],
    [
      'wildSettleTopic',
      [
        [18, '🐝 🍀 🍀 🍀'],
        [14, '🌿 🐟 🦊'],
        [20, '🐝 🦊 ❄️'],
      ],
    ],
  ],
  () => ['nature'],
);
export const TOTAL_STAGES = wildLevels.length;
