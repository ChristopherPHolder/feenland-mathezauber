import type { LakeSign } from './lake-levels';

/** What one lake asks: the sign, and which numbers each side's firefly can fly to. */
export interface LakePlan {
  readonly sign: LakeSign;
  readonly stones: readonly [readonly number[], readonly number[]];
}
export interface LakeStage {
  readonly stage: number;
  readonly cols: number;
  readonly rows: number;
  /** So many lanterns in a row win. */
  readonly need: number;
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
/** The whole table on one big lake, so a match is a single one. */
const BIG = { cols: 6, rows: 6, need: 4 } as const;

export const lakeStages: readonly LakeStage[] = [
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
];

export const lakeStage = (id: string | null | undefined): LakeStage | undefined =>
  lakeStages.find(({ stage }) => id === `lake-${stage}`);
