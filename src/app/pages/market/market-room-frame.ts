import type { AvatarSpec } from '../../core/players/avatar-spec';
import { LUMI_AVATAR } from '../../core/players/hero';
import type { GoodId } from './market-levels';
import type { RoomSpotId } from './market-room-layout';

/** Everything the treehouse room's 3D world draws. It decides nothing. */
export interface RoomFrame {
  /** The treats standing in the room. */
  readonly items: readonly {
    readonly key: string;
    readonly good: GoodId;
    readonly spot: RoomSpotId;
  }[];
  /** The placed item the child picked up to move, lifted and glowing. */
  readonly lifted: string | null;
  /** A treat is in the child's hand: the free spots glow. */
  readonly holding: boolean;
  /** Counts placements; each new one makes the hero fly over and twirl. */
  readonly cheers: number;
  /** Where the latest treat landed. */
  readonly cheerSpot: RoomSpotId | null;
  /** How the hero looks: the player's avatar (issue #514). */
  readonly hero: AvatarSpec;
}

export const EMPTY_ROOM_FRAME: RoomFrame = {
  items: [],
  lifted: null,
  holding: false,
  cheers: 0,
  cheerSpot: null,
  hero: LUMI_AVATAR,
};
