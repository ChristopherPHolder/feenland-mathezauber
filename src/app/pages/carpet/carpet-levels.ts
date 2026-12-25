import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. What makes and judges the carpets is in
// `carpet-tasks.ts`, which loads with the game.

/** Both ends included. */
export type Span = readonly [number, number];

/**
 * How one turn of a level is made. A carpet is a number of strips side by side with the same
 * number of knots in each: 14 strips of 6 knots are 14 × 6.
 */
export type Recipe =
  /** Fold it anywhere, work out the two pieces, put them together. */
  | { readonly kind: 'fold'; readonly strips: Span; readonly knots: Span }
  /** Which two pieces make this carpet? Then: how many knots? */
  | { readonly kind: 'pair'; readonly strips: Span; readonly knots: Span }
  /** One strip short of whole tens: 19 × 6 is 20 × 6 without one strip. */
  | { readonly kind: 'nearly'; readonly tens: Span; readonly knots: Span }
  /** Whole tens: 30 × 4 from 3 × 4. */
  | { readonly kind: 'tens'; readonly tens: Span; readonly knots: Span }
  /** All the knots are known: how many strips? */
  | { readonly kind: 'share'; readonly strips: Span; readonly knots: Span }
  /** Folded both ways, four pieces. */
  | { readonly kind: 'quarters'; readonly strips: Span; readonly knots: Span };
export type TaskKind = Recipe['kind'];
/** The films: one for each kind, one before the tens come in, and one for long carpets. */
export type DemoKind = TaskKind | 'small' | 'long' | 'chunk';

export interface CarpetStage {
  readonly stage: number;
  readonly group: MessageKey;
  /** The carpets of a round; the last one has a pattern of its own and pays double. */
  readonly turns: readonly Recipe[];
  /** The turns before the last come in any order. */
  readonly mixed?: boolean;
  readonly example: string;
  /** The film on the level card. */
  readonly demo: DemoKind;
  readonly masteryStars: 2 | 3;
}

type Row = readonly [strips: Span, knots: Span];
const fold = (strips: Span, knots: Span): Recipe => ({ kind: 'fold', strips, knots });
const folds = (...rows: readonly Row[]): readonly Recipe[] =>
  rows.map(([strips, knots]) => fold(strips, knots));
const pair = (strips: Span, knots: Span): Recipe => ({ kind: 'pair', strips, knots });
const nearly = (tens: Span, knots: Span): Recipe => ({ kind: 'nearly', tens, knots });
const tens = (span: Span, knots: Span): Recipe => ({ kind: 'tens', tens: span, knots });
const share = (strips: Span, knots: Span): Recipe => ({ kind: 'share', strips, knots });
const quarters = (strips: Span, knots: Span): Recipe => ({ kind: 'quarters', strips, knots });

export const carpetStages: readonly CarpetStage[] = [
  {
    stage: 1,
    group: 'carpetFoldTopic',
    turns: folds(
      [
        [6, 6],
        [2, 2],
      ],
      [
        [6, 7],
        [3, 3],
      ],
      [
        [7, 8],
        [3, 4],
      ],
      [
        [7, 9],
        [4, 5],
      ],
      [
        [8, 9],
        [4, 5],
      ],
    ),
    example: '7 · 4 = 5 · 4 + 2 · 4',
    demo: 'small',
    masteryStars: 2,
  },
  {
    stage: 2,
    group: 'carpetFoldTopic',
    turns: folds(
      [
        [6, 7],
        [6, 6],
      ],
      [
        [7, 7],
        [7, 8],
      ],
      [
        [8, 9],
        [6, 7],
      ],
      [
        [7, 8],
        [8, 9],
      ],
      [
        [9, 9],
        [7, 9],
      ],
    ),
    example: '8 · 7 = 5 · 7 + 3 · 7',
    demo: 'small',
    masteryStars: 2,
  },
  {
    stage: 3,
    group: 'carpetFoldTopic',
    turns: folds(
      [
        [11, 11],
        [3, 4],
      ],
      [
        [12, 12],
        [2, 3],
      ],
      [
        [12, 12],
        [4, 5],
      ],
      [
        [13, 13],
        [2, 3],
      ],
      [
        [13, 13],
        [4, 5],
      ],
    ),
    example: '12 · 4 = 10 · 4 + 2 · 4',
    demo: 'fold',
    masteryStars: 2,
  },
  {
    stage: 4,
    group: 'carpetFoldTopic',
    turns: folds(
      [
        [14, 15],
        [2, 3],
      ],
      [
        [14, 16],
        [4, 5],
      ],
      [
        [16, 17],
        [3, 4],
      ],
      [
        [17, 18],
        [4, 5],
      ],
      [
        [18, 19],
        [3, 5],
      ],
    ),
    example: '16 · 4 = 10 · 4 + 6 · 4',
    demo: 'fold',
    masteryStars: 2,
  },
  {
    stage: 5,
    group: 'carpetFoldTopic',
    turns: folds(
      [
        [12, 13],
        [6, 6],
      ],
      [
        [14, 15],
        [6, 7],
      ],
      [
        [13, 16],
        [8, 8],
      ],
      [
        [16, 18],
        [7, 7],
      ],
      [
        [17, 19],
        [8, 9],
      ],
    ),
    example: '14 · 6 = 10 · 6 + 4 · 6',
    demo: 'fold',
    masteryStars: 2,
  },
  {
    stage: 6,
    group: 'carpetCleverTopic',
    turns: [
      pair([12, 13], [3, 5]),
      pair([14, 16], [4, 6]),
      pair([12, 15], [6, 8]),
      pair([16, 19], [3, 6]),
      pair([15, 18], [6, 9]),
    ],
    example: '15 · 6 = 10 · 6 + 5 · 6',
    demo: 'pair',
    masteryStars: 2,
  },
  {
    stage: 7,
    group: 'carpetCleverTopic',
    turns: [
      nearly([1, 1], [4, 6]),
      nearly([2, 2], [3, 5]),
      nearly([2, 2], [6, 7]),
      nearly([3, 3], [3, 5]),
      nearly([2, 3], [6, 9]),
    ],
    example: '19 · 6 = 20 · 6 − 6',
    demo: 'nearly',
    masteryStars: 2,
  },
  {
    stage: 8,
    group: 'carpetBigTopic',
    turns: [
      tens([2, 2], [3, 4]),
      tens([3, 3], [3, 5]),
      tens([4, 5], [4, 6]),
      tens([6, 7], [3, 6]),
      tens([5, 8], [7, 8]),
      tens([6, 9], [6, 9]),
    ],
    example: '30 · 4 = 120',
    demo: 'tens',
    masteryStars: 2,
  },
  {
    stage: 9,
    group: 'carpetBigTopic',
    turns: folds(
      [
        [21, 24],
        [2, 3],
      ],
      [
        [23, 27],
        [3, 4],
      ],
      [
        [31, 34],
        [3, 5],
      ],
      [
        [35, 38],
        [2, 4],
      ],
      [
        [42, 48],
        [3, 5],
      ],
    ),
    example: '34 · 5 = 30 · 5 + 4 · 5',
    demo: 'long',
    masteryStars: 2,
  },
  {
    stage: 10,
    group: 'carpetBigTopic',
    turns: folds(
      [
        [23, 28],
        [6, 7],
      ],
      [
        [43, 47],
        [5, 6],
      ],
      [
        [52, 58],
        [4, 7],
      ],
      [
        [63, 78],
        [6, 8],
      ],
      [
        [82, 98],
        [7, 9],
      ],
    ),
    example: '67 · 8 = 60 · 8 + 7 · 8',
    demo: 'long',
    masteryStars: 2,
  },
  {
    stage: 11,
    group: 'carpetLongTopic',
    turns: [
      share([12, 13], [3, 4]),
      share([13, 15], [4, 5]),
      share([14, 16], [3, 6]),
      share([12, 16], [6, 7]),
      share([16, 19], [4, 8]),
    ],
    example: '84 : 6 = 10 + 4',
    demo: 'share',
    masteryStars: 2,
  },
  {
    stage: 12,
    group: 'carpetLongTopic',
    turns: [
      share([22, 24], [3, 4]),
      share([23, 28], [3, 5]),
      share([31, 36], [3, 5]),
      share([25, 29], [6, 7]),
      share([34, 47], [6, 8]),
    ],
    example: '96 : 4 = 20 + 4',
    demo: 'chunk',
    masteryStars: 2,
  },
  {
    stage: 13,
    group: 'carpetTwiceTopic',
    turns: [
      quarters([11, 13], [12, 12]),
      quarters([13, 14], [12, 13]),
      quarters([12, 13], [13, 14]),
      quarters([14, 16], [13, 15]),
    ],
    example: '14 · 13 = 182',
    demo: 'quarters',
    masteryStars: 2,
  },
  {
    stage: 14,
    group: 'carpetTwiceTopic',
    mixed: true,
    turns: [
      fold([14, 18], [6, 8]),
      nearly([2, 4], [6, 8]),
      share([13, 18], [5, 8]),
      fold([36, 78], [4, 7]),
      share([23, 38], [4, 7]),
      quarters([13, 17], [12, 16]),
    ],
    example: '39 · 7 = 40 · 7 − 7',
    demo: 'fold',
    masteryStars: 3,
  },
];

export const TOTAL_STAGES = carpetStages.length;

export function carpetStage(id: string | null | undefined): CarpetStage | undefined {
  return carpetStages.find((stage) => `carpet-${stage.stage}` === id);
}
export const carpetPosition = (stage: CarpetStage): number => carpetStages.indexOf(stage) + 1;

/** The game's levels in the catalog. */
export const carpetLevels: readonly Level[] = carpetStages.map((stage) => ({
  id: `carpet-${stage.stage}`,
  title: `carpet${stage.stage}` as MessageKey,
  description: `carpet${stage.stage}Help` as MessageKey,
  skills: ['partial-products', stage.group === 'carpetLongTopic' ? 'long-share' : 'long-times'],
  format: 'flying-carpets',
  group: stage.group,
  example: stage.example,
}));
