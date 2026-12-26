import { stagesFrom } from '../../core/level-cards';
import type { MessageKey } from '../../core/messages';
import type { Plan } from './maze-board';
import { mazeLevels } from './maze-levels';

/** How well the hare sees where a push leads, a chance from 0 to 1. */
export interface Mind {
  /** It finds a push that brings it to its book, if there is one. */
  readonly sees: number;
  /** Otherwise it pushes and walks as near to its book as it can, and not just anywhere. */
  readonly plans: number;
}
interface Common {
  /** The number of the level. It stays, wherever the level stands in the game. */
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
  readonly plan: Plan;
}
/**
 * Several books at once: two that one push can open, three to fetch in an order of one's own, or
 * one for the mole and one for the hare, who lends a hand this time.
 */
export type Together = 'two' | 'three' | 'both';
export const BOOKS_OF: Readonly<Record<Together, number>> = { two: 2, three: 3, both: 2 };
/** One book after the other, with as few pushes as possible. */
export interface FetchStage extends Common {
  readonly kind: 'fetch';
  /** How many pushes each book takes at least. */
  readonly moves: readonly number[];
  /** All the books are in the same library, and the mole goes on from where it is. */
  readonly tour?: boolean;
  /** The mole has to walk to the right place before a push, and be carried along. */
  readonly ride?: boolean;
  readonly together?: Together;
}
/** Turn by turn with the hare; whoever has its books first wins. */
export interface MatchStage extends Common {
  readonly kind: 'match';
  readonly need: number;
  readonly mind: Mind;
  /** Both of them look for the same book. */
  readonly same?: boolean;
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

type Rules<S extends MazeStage> = Omit<S, 'group' | 'example'>;
const STAGES: readonly (Rules<FetchStage> | Rules<MatchStage>)[] = [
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
  { stage: 15, kind: 'fetch', plan: plan(4, [1, 2]), moves: [1, 1, 1, 1], together: 'two' },
  { stage: 16, kind: 'fetch', plan: { ...plan(5, [1, 2, 3]), cat: true }, moves: [1, 1, 2, 2] },
  { stage: 17, kind: 'fetch', plan: { ...BIG, doors: true }, moves: [1, 1, 1, 1, 1] },
  { stage: 18, kind: 'fetch', plan: BIG, moves: [1, 1, 1, 1], together: 'both' },
  { stage: 19, kind: 'fetch', plan: BIG, moves: [2, 2, 2], tour: true, together: 'three' },
  { stage: 20, kind: 'match', plan: BIG, need: 3, mind: { sees: 0.55, plans: 0.6 }, same: true },
];
/** The levels in the order they are played. */
export const mazeStages = stagesFrom<MazeStage>(mazeLevels, STAGES);
export const mazeStage = (id: string | null | undefined): MazeStage | undefined =>
  mazeStages.find(({ stage }) => id === `maze-${stage}`);
