import type { Dragon } from '../../core/dragons/dragons';
import type { Outfit } from '../../core/dragons/treasures';
import type { Grumbling, Seat, TugMode } from './tug';

/** A child's dragon, as it looks today. */
export interface Puller {
  readonly dragon: Dragon;
  readonly form: number;
  readonly outfit: Outfit;
}

/** What the scene draws. Counters only go up; the scene plays one move for each step. */
export interface TugFrame {
  readonly mode: TugMode;
  /** `setup` is a playful tug while they choose, `ready` the count-in. */
  readonly phase: 'setup' | 'ready' | 'pulling' | 'won';
  readonly pullers: readonly [Puller, Puller];
  /** −1 the left child (or the team) has won, 1 the right child (or Grumble) has. */
  readonly rope: number;
  readonly pulls: readonly [number, number];
  readonly slips: readonly [number, number];
  readonly together: number;
  readonly grumbling: Grumbling;
  readonly winner: Seat | null;
}
