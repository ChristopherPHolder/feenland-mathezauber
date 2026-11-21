import { DOCUMENT } from '@angular/common';
import { computed, inject, Service, signal } from '@angular/core';
import { GoodId } from './market-levels';
import {
  countBought,
  EMPTY_ROOM,
  ItemKey,
  keepOwned,
  ownedItems,
  parseRoomSave,
  placeItem,
  putBack,
  RoomSave,
  toyBox,
} from './market-room-arrange';
import { RoomSpotId } from './market-room-layout';
import { MarketScores } from './market-scores';

const KEY = 'feenland.market-room.v1';

/**
 * Lumi's treehouse room: how many of each treat she owns and where the child put them. The
 * treats themselves come from the market's shelf (`MarketScores`); this store only adds the
 * copies and the arrangement, and keeps both on the device.
 */
@Service()
export class RoomStore {
  private readonly document = inject(DOCUMENT);
  private readonly scores = inject(MarketScores);
  private readonly save = signal<RoomSave>(this.restore());

  /** Every item Lumi owns, in the order she first bought each treat. */
  readonly owned = computed(() => ownedItems(this.scores.shelf(), this.save().counts));
  /** What stands on each spot. */
  readonly placed = computed(() => keepOwned(this.save().placed, this.owned()));
  /** The items still in the toy box, grouped by treat. */
  readonly toyBox = computed(() => toyBox(this.owned(), this.placed()));
  /** Items never put into the room yet: they wear a "new" sparkle. */
  readonly fresh = computed(() => {
    const seen = new Set(this.save().seen);
    return this.owned().filter((item) => !seen.has(item));
  });

  /**
   * Counts the treats of a finished shopping trip into the room. Call it before
   * `MarketScores.record`. Returns how many items came into the toy box.
   */
  collect(bought: readonly GoodId[]): number {
    const { counts, added } = countBought(this.save().counts, this.scores.shelf(), bought);
    if (added) this.commit({ ...this.save(), counts });
    return added;
  }

  place(item: ItemKey, spot: RoomSpotId) {
    const save = this.save();
    this.commit({
      ...save,
      placed: placeItem(this.placed(), item, spot),
      seen: save.seen.includes(item) ? save.seen : [...save.seen, item],
    });
  }

  putBack(item: ItemKey) {
    this.commit({ ...this.save(), placed: putBack(this.placed(), item) });
  }

  private commit(save: RoomSave) {
    this.save.set(save);
    try {
      this.document.defaultView?.localStorage.setItem(KEY, JSON.stringify({ version: 1, ...save }));
    } catch {
      /* The room stays as it is for this visit. */
    }
  }

  private restore(): RoomSave {
    try {
      return parseRoomSave(
        JSON.parse(this.document.defaultView?.localStorage.getItem(KEY) ?? 'null'),
      );
    } catch {
      return EMPTY_ROOM;
    }
  }
}
