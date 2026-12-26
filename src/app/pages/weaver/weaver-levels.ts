import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

/**
 * The level list, in the order it is played: number in the address, and a picture of its kind. It
 * is in the start bundle; what the turns are is in `weaver-stages.ts`, which loads with the game.
 * A number is never given to another level: scores and the blankets in the hall are kept by it.
 */
const GROUPS: readonly (readonly [
  group: MessageKey,
  cards: readonly (readonly [stage: number, example: string])[],
])[] = [
  [
    'weaverRepeat',
    [
      [1, '● ▲ ● ▲ ● ?'],
      [2, '● ▲ ■ ● ▲ ■ ?'],
      [3, '● ▲ ● ● ● ▲'],
      [13, '● ? ● ▲ ? ▲'],
    ],
  ],
  [
    'weaverPiece',
    [
      [4, '[● ● ▲] ● ● ▲'],
      [5, '[● ▲ ● ■] ● ▲'],
      [14, '●●▲ → ■■◆'],
    ],
  ],
  [
    'weaverMirror',
    [
      [6, '● ▲ | ▲ ?'],
      [7, '● ? ■ | ? ▲ ●'],
      [15, '● ▲ ■ | ■ ● ▲'],
    ],
  ],
  [
    'weaverGrow',
    [
      [16, '●▲ ●▲▲ ●▲▲▲'],
      [8, '1, 3, 5, ?'],
      [9, '4, 7, 10, 13, ?'],
      [17, '3, 8, 6, 11, 9, ?'],
      [10, '3, 6, 12, 24, ?'],
      [18, '1, 2, 4, 7, ?'],
    ],
  ],
  [
    'weaverFar',
    [
      [11, '● ▲ ● ▲ … 10?'],
      [19, '● ● ▲ … 12: ? × ●'],
      [20, '▲▲● | ▲●'],
      [12, '3, 5, 7 … 10?'],
    ],
  ],
];

/** The game's levels in the catalog. */
export const weaverLevels: readonly Level[] = GROUPS.flatMap(([group, cards]) =>
  cards.map(([stage, example]) => ({
    id: `weaver-${stage}`,
    title: `weaver${stage}` as MessageKey,
    description: `weaver${stage}Help` as MessageKey,
    skills: ['patterns'],
    format: 'pattern-weaver',
    group,
    example,
  })),
);
export const TOTAL_STAGES = weaverLevels.length;
