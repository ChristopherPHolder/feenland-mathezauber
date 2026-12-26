import type { Plan } from './maze-board';

/** How well the hare sees where a push leads, a chance from 0 to 1. */
export interface Mind {
  /** It finds a push that brings it to its book, if there is one. */
  readonly sees: number;
  /** Otherwise it pushes and walks as near to its book as it can, and not just anywhere. */
  readonly plans: number;
}
interface Common {
  readonly stage: number;
  readonly plan: Plan;
}
/** One book after the other, with as few pushes as possible. */
export interface FetchStage extends Common {
  readonly kind: 'fetch';
  /** How many pushes each book takes at least. */
  readonly moves: readonly number[];
  /** All the books are in the same library, and the mole goes on from where it is. */
  readonly tour?: boolean;
  /** The mole has to walk to the right place before a push, and be carried along. */
  readonly ride?: boolean;
}
/** Turn by turn with the hare; whoever has its books first wins. */
export interface MatchStage extends Common {
  readonly kind: 'match';
  readonly need: number;
  readonly mind: Mind;
}
export type MazeStage = FetchStage | MatchStage;

const plan = (size: number, lines: readonly number[], spare = false): Plan => ({
  size,
  rows: lines,
  cols: lines,
  spare,
});
const SMALL = plan(3, [1], true);
const BIG = plan(5, [1, 3], true);
const WHOLE = plan(7, [1, 3, 5], true);

export const mazeStages: readonly MazeStage[] = [
  { stage: 1, kind: 'fetch', plan: { ...plan(3, [1]), cols: [] }, moves: [1, 1, 1, 1, 1] },
  { stage: 2, kind: 'fetch', plan: plan(3, [1]), moves: [1, 1, 1, 1, 1] },
  { stage: 3, kind: 'fetch', plan: plan(4, [1, 2]), moves: [1, 1, 1, 1, 2] },
  { stage: 4, kind: 'fetch', plan: plan(4, [1, 2]), moves: [1, 2, 2, 2] },
  { stage: 5, kind: 'fetch', plan: plan(5, [1, 3]), moves: [1, 1, 1, 2], ride: true },
  { stage: 6, kind: 'fetch', plan: SMALL, moves: [1, 1, 1, 1, 1] },
  { stage: 7, kind: 'fetch', plan: BIG, moves: [1, 1, 1, 1, 1] },
  { stage: 8, kind: 'fetch', plan: BIG, moves: [1, 1, 2, 2] },
  { stage: 9, kind: 'fetch', plan: BIG, moves: [1, 1, 1, 1, 1], tour: true },
  { stage: 10, kind: 'fetch', plan: BIG, moves: [1, 2, 1, 2], tour: true },
  { stage: 11, kind: 'match', plan: BIG, need: 3, mind: { sees: 0.25, plans: 0.2 } },
  { stage: 12, kind: 'match', plan: BIG, need: 3, mind: { sees: 0.45, plans: 0.4 } },
  { stage: 13, kind: 'match', plan: BIG, need: 4, mind: { sees: 0.6, plans: 0.6 } },
  { stage: 14, kind: 'match', plan: WHOLE, need: 3, mind: { sees: 0.75, plans: 0.7 } },
];
export const mazeStage = (id: string | null | undefined): MazeStage | undefined =>
  mazeStages.find(({ stage }) => id === `maze-${stage}`);
