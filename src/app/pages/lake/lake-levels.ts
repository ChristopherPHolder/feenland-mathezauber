import type { Level, Translate } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

/** How the two fireflies' numbers make one: with minus, the bigger number always comes first. */
export type LakeSign = '+' | '−' | '×' | '÷';

/**
 * What the catalog knows about a level: its number in the address, a sum of its kind, and the sums
 * the fact memory and the skill report file it under (`core/skills`). Its boards are made in
 * `lake-stages.ts`, so the first download does not carry them.
 */
type LakeCard = readonly [stage: number, example: Level['example'], sums: string];

/** In the order they are played. A number is never given to another level: scores are kept by it. */
const GROUPS: readonly (readonly [group: MessageKey, cards: readonly LakeCard[]])[] = [
  [
    'lakeSmall',
    [
      [1, '2 + 3', 'plus10'],
      [2, '4 + 5', 'plus10'],
      [12, '5 + 3', 'plus10'],
      [3, '9 − 4', 'minus10'],
      [13, '8 − 5', 'minus10'],
    ],
  ],
  [
    'lakeTwenty',
    [
      [4, '8 + 7', 'plus10'],
      [5, '13 − 6', 'plusMinus20'],
      [14, '9 + 6', 'plus10'],
    ],
  ],
  [
    'lakeHundred',
    [
      [6, '34 + 20', 'plusMinus100'],
      [15, '74 − 30', 'plusMinus100'],
      [16, '28 + 6', 'plusMinus100'],
      [17, '43 + 34', 'twoDigit'],
    ],
  ],
  [
    'lakeTimes',
    [
      [7, '5 × 6', 'easyTimes'],
      [8, '4 × 7', 'times34'],
      [9, '7 × 8', 'times6789'],
      [18, (t: Translate) => `24 ${t('divide')} 4`, 'shareHard'],
    ],
  ],
  [
    'lakeMasters',
    [
      [10, '3 × ? = 24', 'hardTimes'],
      [19, '6 × 40', 'bigTimes'],
      [20, '★ ★', 'bigMix'],
      [11, '★ ★ ★', 'grandMix'],
    ],
  ],
];

export const LAKE_ORDER: readonly number[] = GROUPS.flatMap(([, cards]) =>
  cards.map(([stage]) => stage),
);
export const TOTAL_STAGES = LAKE_ORDER.length;

export const lakeLevels: readonly Level[] = GROUPS.flatMap(([group, cards]) =>
  cards.map(([stage, example, sums]) => ({
    id: `lake-${stage}`,
    example,
    title: `lake${stage}` as MessageKey,
    description: `lake${stage}Help` as MessageKey,
    skills: ['fluency', sums],
    format: 'lake',
    group,
  })),
);
