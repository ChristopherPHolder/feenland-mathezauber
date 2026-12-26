import type { Beast, Offer, Pile } from './farm-rules';

/** From the smallest to the largest that may be asked for. */
export type Span = readonly [from: number, to: number];

/** How well the fox runs its farm, a chance from 0 to 1. */
export interface Mind {
  /** It does what brings it to a full truck soonest. Otherwise it buys or saves as it likes. */
  readonly plans: number;
}
interface Common {
  readonly stage: number;
  /** The animals at the stall, cheapest first. */
  readonly stall: readonly Offer[];
  /** What the farm starts with. */
  readonly herd: readonly Beast[];
  readonly goods: Pile;
  readonly places: number;
}
/** One truck after the other, each full after as few nights as possible. */
export interface OrderStage extends Common {
  readonly kind: 'order';
  /** What a truck may ask for: eggs, milk, wool. */
  readonly asks: readonly [Span, Span, Span];
  /** The fewest nights each truck takes. */
  readonly nights: readonly Span[];
  /** The farm stays as it is when the next truck comes. */
  readonly grows?: boolean;
  /** Something new comes first: here nobody can buy too much. */
  readonly easy?: boolean;
}
/** Day by day with the fox: whoever has filled so many trucks first wins. */
export interface MatchStage extends Common {
  readonly kind: 'match';
  readonly need: number;
  /** So many trucks wait at once. */
  readonly trucks: number;
  readonly mind: Mind;
}
export type FarmStage = OrderStage | MatchStage;

const at = (beast: Beast, egg: number, milk = 0): Offer => ({ beast, price: [egg, milk, 0] });
const HEN = at('hen', 3);
const GOOSE = at('goose', 5);
const COW = at('cow', 4);
const SHEEP = at('sheep', 0, 2);
const NONE: Span = [0, 0];

export const farmStages: readonly FarmStage[] = [
  { stage: 1, kind: 'order', stall: [at('hen', 2)], herd: ['hen'], goods: [2, 0, 0], places: 6, asks: [[6, 9], NONE, NONE], nights: [[3, 3], [3, 4], [4, 4]] },
  { stage: 2, kind: 'order', stall: [at('hen', 2)], herd: ['hen'], goods: [1, 0, 0], places: 8, asks: [[10, 18], NONE, NONE], nights: [[5, 6], [6, 6], [6, 7]] },
  { stage: 3, kind: 'order', stall: [HEN], herd: ['hen', 'hen'], goods: [2, 0, 0], places: 8, asks: [[14, 24], NONE, NONE], nights: [[5, 6], [6, 6], [6, 7]] },
  { stage: 4, kind: 'order', stall: [HEN, GOOSE], herd: ['hen', 'hen'], goods: [3, 0, 0], places: 8, asks: [[16, 30], NONE, NONE], nights: [[5, 6], [6, 6], [6, 7]] },
  { stage: 5, kind: 'order', stall: [HEN, COW], herd: ['hen', 'hen'], goods: [2, 0, 0], places: 8, asks: [NONE, [3, 8], NONE], nights: [[4, 4], [4, 5], [5, 6]], easy: true },
  { stage: 6, kind: 'order', stall: [HEN, COW], herd: ['hen', 'hen'], goods: [3, 0, 0], places: 8, asks: [[4, 12], [2, 8], NONE], nights: [[4, 5], [5, 5], [5, 6]] },
  { stage: 7, kind: 'order', stall: [COW, SHEEP], herd: ['hen', 'hen'], goods: [4, 0, 0], places: 8, asks: [NONE, [0, 4], [2, 6]], nights: [[4, 5], [5, 5], [5, 6]] },
  { stage: 8, kind: 'order', stall: [HEN, COW, SHEEP], herd: ['hen', 'hen'], goods: [3, 0, 0], places: 9, asks: [[4, 24], [2, 14], [0, 10]], nights: [[4, 5], [3, 4], [3, 4]], grows: true },
  { stage: 9, kind: 'order', stall: [HEN, GOOSE], herd: ['hen', 'hen'], goods: [2, 0, 0], places: 4, asks: [[14, 30], NONE, NONE], nights: [[5, 6], [6, 7], [6, 7]] },
  { stage: 10, kind: 'order', stall: [HEN, GOOSE, COW], herd: ['hen', 'hen'], goods: [3, 0, 0], places: 5, asks: [[6, 16], [3, 10], NONE], nights: [[4, 5], [5, 6], [6, 6]] },
  { stage: 11, kind: 'order', stall: [HEN, COW, SHEEP], herd: ['hen', 'hen'], goods: [3, 0, 0], places: 6, asks: [[4, 12], [2, 8], [2, 8]], nights: [[5, 6], [6, 6], [6, 7]] },
  { stage: 12, kind: 'match', stall: [HEN, GOOSE], herd: ['hen', 'hen'], goods: [2, 0, 0], places: 8, need: 3, trucks: 2, mind: { plans: 0.3 } },
  { stage: 13, kind: 'match', stall: [HEN, COW], herd: ['hen', 'hen'], goods: [2, 0, 0], places: 8, need: 3, trucks: 2, mind: { plans: 0.5 } },
  { stage: 14, kind: 'match', stall: [HEN, GOOSE, COW, SHEEP], herd: ['hen', 'hen'], goods: [3, 0, 0], places: 8, need: 3, trucks: 3, mind: { plans: 0.75 } },
]; // prettier-ignore
export const farmStage = (id: string | null | undefined): FarmStage | undefined =>
  farmStages.find(({ stage }) => id === `farm-${stage}`);
