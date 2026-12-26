import { levelsFrom } from '../../core/level-cards';

/** The levels of the Beaver Bridge in the catalog. */
export const bridgeLevels = levelsFrom(
  'bridge',
  'bridge',
  [
    [
      'bridgeCm',
      [
        [1, '0 → 7 = 7 cm'],
        [2, '0 → 16 = 16 cm'],
        [3, '10 + 3 = 13 cm'],
        [4, '2 → 9 = 7 cm'],
        [15, '7 cm + ½ cm = 7½ cm'],
        [16, '4 → 11 = 7 cm'],
      ],
    ],
    [
      'bridgeUnits',
      [
        [5, '1 dm 4 cm = 14 cm'],
        [12, '10 + 4 = 14 cm'],
        [17, '3 + 3 + 3 + 3 = 12 cm'],
        [6, '1 m 30 cm = 130 cm'],
        [7, '2 cm 4 mm = 24 mm'],
      ],
    ],
    [
      'bridgeBuild',
      [
        [8, '15 cm = 9 cm + □'],
        [18, '18 cm = 5 cm + □ + 6 cm'],
        [19, '□ + □ + □ = 15 cm'],
        [13, '2 dm = 8 cm + □'],
        [9, '≈ 8 cm'],
        [10, '30 mm = 3 cm'],
        [14, '1 dm 4 cm = 140 mm'],
        [20, '9 cm + 6 cm = 15 cm'],
        [11, '1 m = 10 dm = 100 cm'],
      ],
    ],
  ],
  () => ['measurement', 'length'],
);
export const TOTAL_STAGES = bridgeLevels.length;
