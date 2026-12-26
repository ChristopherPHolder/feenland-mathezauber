import { levelsFrom } from '../../core/level-cards';

/** The levels of the Fairy Market in the catalog. */
export const marketLevels = levelsFrom(
  'market',
  'market',
  [
    [
      'marketCoins',
      [
        [1, '2 € + 2 € + 1 €', 'coinByCoin'],
        [2, '10 € + 5 € + 2 €', 'notes'],
      ],
    ],
    ['marketEnough', [[3, '9 € · 7 € ✓', 'enough']]],
    [
      'marketLeft',
      [
        [4, '10 € − 6 €', 'left'],
        [5, '20 € − 7 € − 5 €', 'spree'],
      ],
    ],
    [
      'marketAdding',
      [
        [6, '4 € + 7 €', 'twoTreats'],
        [7, '3 € + 5 € + 2 €', 'list'],
      ],
    ],
    [
      'marketChange',
      [
        [8, '10 € − 7 €', 'change10'],
        [9, '20 € − 13 €', 'change20'],
        [10, '7 € → 10 €', 'till'],
      ],
    ],
    [
      'marketPlan',
      [
        [11, '10 € − 3 € − 4 €', 'party'],
        [12, '15 € − 9 €', 'jar'],
      ],
    ],
    [
      'marketCents',
      [
        [13, '50 c + 20 c + 5 c', 'cents'],
        [14, '1 € − 40 c', 'fullEuro'],
        [15, '1 € 40 c', 'comma'],
        [16, '2 € 70 c', 'bakery'],
        [20, '3,60 € → 5 €', 'centTill'],
      ],
    ],
    [
      'marketOffers',
      [
        [17, '3 → 6 €', 'one'],
        [18, '4 → 8 € · 5 → 15 €', 'better'],
        [19, '3 + 1 + 1', 'packs'],
      ],
    ],
  ],
  (skill) => ['money', skill],
);
export const TOTAL_STAGES = marketLevels.length;
