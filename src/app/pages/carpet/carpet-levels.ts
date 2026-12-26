import type { MessageKey } from '../../core/messages';
import { stagesFrom } from '../../core/level-cards';
import { carpetLevels } from './carpet-cards';
export { carpetLevels, TOTAL_STAGES } from './carpet-cards';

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
  /** Two carpets with strips of the same length, sewn together to whole tens: 17 × 4 + 3 × 4. */
  | { readonly kind: 'join'; readonly tens: Span; readonly part: Span; readonly knots: Span }
  /** Two or three strips off whole tens, on either side: 18 × 6 is 20 × 6 without two strips. */
  | {
      readonly kind: 'round';
      readonly tens: Span;
      readonly gaps: readonly number[];
      readonly knots: Span;
    }
  /** Half the carpet hangs under the other half: 16 × 5 is 8 × 10. */
  | { readonly kind: 'swap'; readonly half: Span; readonly knots: Span }
  /** Somebody nibbled holes into it: all the knots without the ones that are missing. */
  | {
      readonly kind: 'hole';
      readonly strips: readonly number[];
      readonly knots: Span;
      readonly holes: 1 | 2;
    }
  /** All the knots are known: how many strips? With `loose`, some knots fill no strip. */
  | {
      readonly kind: 'share';
      readonly strips: Span;
      readonly knots: Span;
      readonly loose?: true;
    }
  /** Tens times tens: blocks of a hundred knots. */
  | { readonly kind: 'blocks'; readonly across: Span; readonly down: Span }
  /** Folded both ways, four pieces. */
  | { readonly kind: 'quarters'; readonly strips: Span; readonly knots: Span };
export type TaskKind = Recipe['kind'];
/** The films: one for each kind, one before the tens come in, and one for long carpets. */
export type DemoKind = TaskKind | 'small' | 'long' | 'chunk' | 'loose';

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
const loose = (strips: Span, knots: Span): Recipe => ({
  kind: 'share',
  strips,
  knots,
  loose: true,
});
const join = (span: Span, part: Span, knots: Span): Recipe => ({
  kind: 'join',
  tens: span,
  part,
  knots,
});
const round = (span: Span, gaps: readonly number[], knots: Span): Recipe => ({
  kind: 'round',
  tens: span,
  gaps,
  knots,
});
const swap = (half: Span, knots: Span): Recipe => ({ kind: 'swap', half, knots });
const hole = (strips: readonly number[], knots: Span, holes: 1 | 2 = 1): Recipe => ({
  kind: 'hole',
  strips,
  knots,
  holes,
});
const blocks = (across: Span, down: Span): Recipe => ({ kind: 'blocks', across, down });
const quarters = (strips: Span, knots: Span): Recipe => ({ kind: 'quarters', strips, knots });

export const carpetStages = stagesFrom<CarpetStage>(carpetLevels, [
  {
    stage: 1,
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
    demo: 'small',
    masteryStars: 2,
  },
  {
    stage: 2,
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
    demo: 'small',
    masteryStars: 2,
  },
  {
    stage: 3,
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
    demo: 'fold',
    masteryStars: 2,
  },
  {
    stage: 4,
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
    demo: 'fold',
    masteryStars: 2,
  },
  {
    stage: 5,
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
    demo: 'fold',
    masteryStars: 2,
  },
  {
    stage: 6,
    turns: [
      pair([12, 13], [3, 5]),
      pair([14, 16], [4, 6]),
      pair([12, 15], [6, 8]),
      pair([16, 19], [3, 6]),
      pair([15, 18], [6, 9]),
    ],
    demo: 'pair',
    masteryStars: 2,
  },
  {
    stage: 15,
    turns: [
      join([1, 1], [2, 4], [6, 8]),
      join([2, 2], [3, 8], [3, 5]),
      join([2, 2], [3, 9], [6, 9]),
      join([3, 3], [4, 8], [3, 6]),
      join([3, 4], [12, 18], [4, 7]),
    ],
    demo: 'join',
    masteryStars: 2,
  },
  {
    stage: 7,
    turns: [
      nearly([1, 1], [4, 6]),
      nearly([2, 2], [3, 5]),
      nearly([2, 2], [6, 7]),
      nearly([3, 3], [3, 5]),
      nearly([2, 3], [6, 9]),
    ],
    demo: 'nearly',
    masteryStars: 2,
  },
  {
    stage: 8,
    turns: [
      tens([2, 2], [3, 4]),
      tens([3, 3], [3, 5]),
      tens([4, 5], [4, 6]),
      tens([6, 7], [3, 6]),
      tens([5, 8], [7, 8]),
      tens([6, 9], [6, 9]),
    ],
    demo: 'tens',
    masteryStars: 2,
  },
  {
    stage: 16,
    turns: [
      round([2, 2], [-2], [4, 6]),
      round([2, 2], [2, 3], [5, 8]),
      round([3, 3], [-2], [4, 7]),
      round([3, 4], [-3], [4, 6]),
      round([4, 5], [2, 3], [6, 8]),
      round([4, 6], [-2, -3], [6, 9]),
    ],
    demo: 'round',
    masteryStars: 2,
  },
  {
    stage: 17,
    turns: [
      swap([7, 8], [5, 5]),
      swap([9, 12], [5, 5]),
      swap([13, 16], [5, 5]),
      swap([17, 24], [5, 5]),
      swap([6, 9], [15, 15]),
    ],
    demo: 'swap',
    masteryStars: 2,
  },
  {
    stage: 9,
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
    demo: 'long',
    masteryStars: 2,
  },
  {
    stage: 10,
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
    demo: 'long',
    masteryStars: 2,
  },
  {
    stage: 18,
    turns: [
      hole([20], [5, 7]),
      hole([12, 15], [6, 8]),
      hole([30], [6, 8]),
      hole([20, 30], [7, 9], 2),
      hole([14, 16, 25], [7, 9], 2),
    ],
    demo: 'hole',
    masteryStars: 2,
  },
  {
    stage: 11,
    turns: [
      share([12, 13], [3, 4]),
      share([13, 15], [4, 5]),
      share([14, 16], [3, 6]),
      share([12, 16], [6, 7]),
      share([16, 19], [4, 8]),
    ],
    demo: 'share',
    masteryStars: 2,
  },
  {
    stage: 12,
    turns: [
      share([22, 24], [3, 4]),
      share([23, 28], [3, 5]),
      share([31, 36], [3, 5]),
      share([25, 29], [6, 7]),
      share([34, 47], [6, 8]),
    ],
    demo: 'chunk',
    masteryStars: 2,
  },
  {
    stage: 19,
    turns: [
      loose([12, 13], [5, 6]),
      loose([14, 16], [4, 6]),
      loose([15, 18], [6, 8]),
      loose([22, 25], [3, 5]),
      loose([26, 38], [6, 8]),
    ],
    demo: 'loose',
    masteryStars: 2,
  },
  {
    stage: 20,
    turns: [
      blocks([3, 3], [2, 2]),
      blocks([2, 2], [3, 3]),
      blocks([4, 5], [2, 2]),
      blocks([3, 4], [3, 3]),
      blocks([5, 6], [3, 3]),
    ],
    demo: 'blocks',
    masteryStars: 2,
  },
  {
    stage: 13,
    turns: [
      quarters([11, 13], [12, 12]),
      quarters([13, 14], [12, 13]),
      quarters([12, 13], [13, 14]),
      quarters([14, 16], [13, 15]),
    ],
    demo: 'quarters',
    masteryStars: 2,
  },
  {
    stage: 14,
    mixed: true,
    turns: [
      fold([14, 18], [6, 8]),
      round([3, 5], [-2, 2], [6, 8]),
      hole([15, 20, 30], [6, 8]),
      fold([36, 78], [4, 7]),
      loose([23, 38], [4, 7]),
      quarters([13, 17], [12, 16]),
    ],
    demo: 'fold',
    masteryStars: 3,
  },
]);

export function carpetStage(id: string | null | undefined): CarpetStage | undefined {
  return carpetStages.find((stage) => `carpet-${stage.stage}` === id);
}
export const carpetPosition = (stage: CarpetStage): number => carpetStages.indexOf(stage) + 1;
