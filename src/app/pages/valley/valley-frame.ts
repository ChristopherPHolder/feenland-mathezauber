import type { Dragon } from '../../core/dragons/dragons';
import type { Outfit } from '../../core/dragons/treasures';
import type { LandId } from '../../core/valley/lands';
import type { FriendId, Patches } from '../../core/valley/valley';

export interface ValleyDragon {
  readonly dragon: Dragon;
  readonly stage: number;
  readonly outfit: Outfit;
}

/** Something that just happened, for the scene to celebrate; a new number plays it once. */
export interface ValleyEvent {
  readonly n: number;
  /** A patch planted or put on, a friend found, somebody (or the globe) petted, a trip begun,
   * the ship on its way to the next land. */
  readonly kind: 'plant' | 'meet' | 'pet' | 'depart' | 'sail';
  /** A patch number, a friend's id, a dragon's, `globe` or a land. */
  readonly target: number | string;
}

/** Everything the valley's 3D world draws. It decides nothing. */
export interface ValleyFrame {
  readonly land: LandId;
  readonly patches: Patches;
  /** The patch the child has tapped. */
  readonly selected: number | null;
  readonly friends: readonly FriendId[];
  /** Friends at the edge of the land: dark shapes that peek out. */
  readonly waiting: readonly FriendId[];
  readonly dragons: readonly ValleyDragon[];
  /** The dragon on a trip; `back` once it has landed with its postcard. */
  readonly traveller: (ValleyDragon & { readonly back: boolean }) | null;
  /** The place inside the snow globe. */
  readonly globe: string | null;
  /** How much of the flying ship is built, 0 to 1. */
  readonly ship: number;
  readonly event: ValleyEvent | null;
}
