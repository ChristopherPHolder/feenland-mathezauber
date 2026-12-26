import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

/**
 * The level list, in the order it is played: number in the address, and a picture of its kind. It
 * is in the start bundle; how the rounds are made is in `fair-stages.ts`, which loads with the
 * game. A number is never given to another level: scores and the lights of the fair are kept by it.
 */
const GROUPS: readonly (readonly [
  group: MessageKey,
  skill: string,
  cards: readonly (readonly [stage: number, example: string])[],
])[] = [
  [
    'fairBagTopic',
    'chance',
    [
      [1, '●●● → ●'],
      [2, '●●●▲ → ●'],
      [13, '●▲ ← ?'],
      [3, '●●●▲▲'],
      [4, '●●▲ | ●▲▲'],
      [14, '●●▲ → ●▲'],
      [15, '? → ●'],
    ],
  ],
  [
    'fairPlayTopic',
    'chance',
    [
      [5, '● = ▲'],
      [16, '●▲ = ●●▲▲'],
      [6, '●▲●▲●▲'],
      [17, '●▲▲▲'],
      [18, '⚅ | ⚀⚁'],
      [7, '⚅ + ⚀ = 7'],
    ],
  ],
  [
    'fairWaysTopic',
    'combinations',
    [
      [8, '2 · 2'],
      [9, '3 · 2'],
      [19, '3 · 2 − 1'],
      [10, '2 · 2 · 2'],
      [11, '●▲■ ▲●■'],
      [20, '●▲ ●■ ▲■'],
      [12, '4 · 3 = ?'],
    ],
  ],
];

/** The game's levels in the catalog. */
export const fairLevels: readonly Level[] = GROUPS.flatMap(([group, skill, cards]) =>
  cards.map(([stage, example]) => ({
    id: `fair-${stage}`,
    title: `fair${stage}` as MessageKey,
    description: `fair${stage}Help` as MessageKey,
    skills: [skill],
    format: 'wishing-fair',
    group,
    example,
  })),
);
