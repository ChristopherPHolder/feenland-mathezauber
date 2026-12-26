import { LAKE_ORDER, type LakeSign } from './lake-levels';

/** What one lake asks: the sign, and which numbers each side's firefly can fly to. */
export interface LakePlan {
  readonly sign: LakeSign;
  readonly stones: readonly [readonly number[], readonly number[]];
  /** Where this lake is not like the others of its level. */
  readonly board?: Partial<LakeBoard>;
}
export type LakeShape = 'row' | 'corner' | 'square';
/** The lake itself: its size, what wins on it, and the stones that lie in it. */
export interface LakeBoard {
  readonly cols: number;
  readonly rows: number;
  /** So many lanterns in a row win. */
  readonly need: number;
  /** What wins: a row, three lanterns round a corner instead, or a square of four as well. */
  readonly shape?: LakeShape;
  /** Places with a rock and no pad: every row ends there. */
  readonly rocks?: readonly number[];
}
export interface LakeStage extends LakeBoard {
  readonly stage: number;
  /** One plan per lake of a match, at most three; who has won most of them wins the match. */
  readonly plans: readonly LakePlan[];
}

const run = (from: number, to: number): readonly number[] =>
  Array.from({ length: to - from + 1 }, (_, n) => from + n);

/** The same numbers for both sides. */
const shared = (sign: LakeSign, stones: readonly number[]): LakePlan => ({
  sign,
  stones: [stones, stones],
});
const always = (plan: LakePlan): readonly LakePlan[] => [plan, plan, plan];
/**
 * Each side has numbers of its own. The child has the `mine` numbers on the first and the third
 * lake, and the others in between, so both sides meet both kinds.
 */
const turning = (
  sign: LakeSign,
  theirs: readonly number[],
  mine: readonly [readonly number[], readonly number[], readonly number[]],
): readonly LakePlan[] =>
  mine.map((own, lake) => ({ sign, stones: lake === 1 ? [theirs, own] : [own, theirs] }));
const turned = (sign: LakeSign, theirs: readonly number[], mine: readonly number[]) =>
  turning(sign, theirs, [mine, mine, mine]);

const SMALL = { cols: 4, rows: 4, need: 3 } as const;
const CORNER = { cols: 4, rows: 4, need: 3, shape: 'corner' } as const;
const ROCKS = { cols: 5, rows: 4, need: 3, rocks: [6, 13] } as const;
/** Rows of four alone would end in a tie too often here, so a square of four wins too. */
const WIDE = { cols: 5, rows: 5, need: 4, shape: 'square' } as const;
/** The whole table on one big lake, so a match is a single one. */
const BIG = { cols: 6, rows: 6, need: 4 } as const;

const STAGES: readonly LakeStage[] = [
  { stage: 1, ...SMALL, plans: always(shared('+', run(1, 3))) },
  { stage: 2, ...SMALL, plans: always(shared('+', run(1, 5))) },
  { stage: 3, ...SMALL, plans: always(shared('−', run(1, 9))) },
  { stage: 4, ...SMALL, plans: always(shared('+', run(4, 9))) },
  { stage: 5, ...SMALL, plans: turned('−', run(11, 16), run(3, 8)) },
  { stage: 6, ...SMALL, plans: turned('+', [14, 23, 31, 45, 52], [10, 20, 30, 40]) },
  {
    stage: 7,
    ...SMALL,
    plans: turning(
      '×',
      [2, 5, 10],
      [
        [3, 4, 6, 9],
        [4, 5, 7, 8],
        [3, 6, 7, 8],
      ],
    ),
  },
  {
    stage: 8,
    ...SMALL,
    plans: turning(
      '×',
      [2, 3, 4, 5],
      [
        [3, 4, 6, 7, 9],
        [4, 6, 7, 8],
        [5, 6, 7, 8, 9],
      ],
    ),
  },
  {
    stage: 9,
    ...SMALL,
    plans: turning(
      '×',
      [6, 7, 8, 9],
      [
        [3, 4, 5, 6, 7],
        [4, 6, 7, 8],
        [5, 7, 8, 9],
      ],
    ),
  },
  { stage: 10, ...BIG, plans: [shared('×', run(2, 9))] },
  {
    stage: 11,
    ...SMALL,
    plans: [
      shared('+', run(5, 9)),
      { sign: '−', stones: [run(12, 17), run(4, 9)] },
      shared('×', run(2, 9)),
    ],
  },
  { stage: 12, ...CORNER, plans: always(shared('+', run(1, 5))) },
  { stage: 13, ...ROCKS, plans: always(shared('−', run(1, 9))) },
  { stage: 14, ...WIDE, plans: [shared('+', run(4, 9))] },
  { stage: 15, ...ROCKS, plans: turned('−', [52, 63, 74, 85, 96], [10, 20, 30, 40]) },
  { stage: 16, ...CORNER, plans: turned('+', [17, 28, 36, 45], [4, 5, 6, 7, 8]) },
  // The ones never go past nine, so tens and ones can be added apart.
  { stage: 17, ...SMALL, plans: turned('+', [12, 24, 31, 43], [15, 22, 34, 41]) },
  {
    stage: 18,
    ...SMALL,
    // Every number can be shared by every other one, without a rest.
    plans: [
      {
        sign: '÷',
        stones: [
          [2, 3, 4, 6],
          [12, 24, 36],
        ],
      },
      {
        sign: '÷',
        stones: [
          [16, 24, 32, 40],
          [2, 4, 8],
        ],
      },
      {
        sign: '÷',
        stones: [
          [2, 3, 6, 9],
          [18, 36, 54],
        ],
      },
    ],
  },
  {
    stage: 19,
    ...WIDE,
    plans: [
      {
        sign: '×',
        stones: [
          [3, 4, 6, 7, 8],
          [20, 30, 40, 50],
        ],
      },
    ],
  },
  {
    stage: 20,
    ...SMALL,
    plans: [
      {
        sign: '+',
        stones: [
          [6, 7, 8, 9],
          [15, 27, 38, 46],
        ],
        board: ROCKS,
      },
      {
        sign: '÷',
        stones: [
          [24, 36, 48],
          [2, 3, 4, 6],
        ],
        board: CORNER,
      },
      { ...shared('×', run(3, 9)), board: ROCKS },
    ],
  },
];

/** All the lakes, in the order they are played. */
export const lakeStages: readonly LakeStage[] = LAKE_ORDER.map((id) =>
  STAGES.find(({ stage }) => stage === id)!,
);
/** The lake of a match with this number, from 0, on the board it is played on. */
export const lakeBoard = (stage: LakeStage, index: number): LakeStage => ({
  ...stage,
  ...stage.plans[index]!.board,
});

export const lakeStage = (id: string | null | undefined): LakeStage | undefined =>
  lakeStages.find(({ stage }) => id === `lake-${stage}`);
