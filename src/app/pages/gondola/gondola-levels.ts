import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

/**
 * What the first download needs to know about the Mountain Gondola: a card for each level. The
 * sums and the rules are in `gondola-stages.ts`, which only the game loads.
 */

/** The trick a level is about; it also picks the level's help card. */
export type GondolaTrick =
  | 'fill9'
  | 'fill8'
  | 'fill76'
  | 'fillAny'
  | 'fillHead'
  | 'down'
  | 'downTake'
  | 'upDown'
  | 'tour'
  | 'bigUp'
  | 'bigDown'
  | 'bigBig'
  | 'downTens'
  | 'overHundred'
  | 'underHundred'
  | 'express'
  | 'expressBig'
  | 'missing'
  | 'bigTour'
  | 'master';

type GondolaCard = readonly [stage: number, trick: GondolaTrick, example: string];

/** In the order they are played. A number is never given to another level: stars are kept by it. */
const GROUPS: readonly (readonly [group: MessageKey, cards: readonly GondolaCard[]])[] = [
  [
    'gondolaFill',
    [
      [1, 'fill9', '9 + 4 → 10 + 3'],
      [2, 'fill8', '8 + 5 → 10 + 3'],
      [3, 'fill76', '7 + 6 → 10 + 3'],
      [4, 'fillAny', '5 + 8 → 8 + 5'],
      [13, 'fillHead', '8 + 7 = ?'],
    ],
  ],
  [
    'gondolaDown',
    [
      [5, 'down', '13 − 5 → 10 − 2'],
      [6, 'downTake', '13 − 9 → 1 + 3'],
      [14, 'upDown', '8 + 6 · 14 − 6'],
      [15, 'tour', '8 + 5 → − 6 → + 7'],
    ],
  ],
  [
    'gondolaBig',
    [
      [7, 'bigUp', '47 + 6 → 50 + 3'],
      [8, 'bigDown', '43 − 6 → 40 − 3'],
      [9, 'bigBig', '38 + 25 → 40 + 23'],
      [16, 'downTens', '63 − 25 → 40 − 2'],
      [17, 'overHundred', '94 + 8 → 100 + 2'],
      [18, 'underHundred', '103 − 6 → 100 − 3'],
    ],
  ],
  [
    'gondolaClever',
    [
      [10, 'express', '34 + 9 → 44 − 1'],
      [11, 'expressBig', '63 − 9 → 53 + 1'],
      [19, 'missing', '28 + □ = 35'],
      [20, 'bigTour', '38 + 25 → − 9'],
      [12, 'master', '38 + 25 · 43 − 6'],
    ],
  ],
];

export const GONDOLA_ORDER = GROUPS.flatMap(([group, cards]) =>
  cards.map(([stage, trick, example]) => ({ stage, group, trick, example })),
);
export const TOTAL_STAGES = GONDOLA_ORDER.length;

export const gondolaLevels: readonly Level[] = GONDOLA_ORDER.map(
  ({ stage, group, trick, example }) => ({
    id: `gondola-${stage}`,
    example,
    title: `gondola${stage}` as MessageKey,
    description: `gondola${stage}Help` as MessageKey,
    skills: ['bridging-ten', trick],
    format: 'gondola',
    group,
  }),
);
