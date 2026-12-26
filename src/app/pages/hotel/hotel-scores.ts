import { computed, Service } from '@angular/core';
import { isLevelOf } from '../../core/level-cards';
import { saved } from '../../core/saved';
import { hotelLevels } from './hotel-levels';

const KEY = 'feenland.hotel.v1';

export interface HotelRecord {
  readonly version: 1;
  /** Most points per level. A level that is in here has its guest in the book. */
  readonly best: Readonly<Record<string, number>>;
}
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export function parseHotel(value: unknown): HotelRecord {
  const best = isRecord(value) && value['version'] === 1 ? value['best'] : null;
  return {
    version: 1,
    best: Object.fromEntries(
      Object.entries(isRecord(best) ? best : {}).filter(
        (entry): entry is [string, number] =>
          isLevelOf(hotelLevels, entry[0]) &&
          Number.isInteger(entry[1]) &&
          (entry[1] as number) >= 0 &&
          (entry[1] as number) < 1e6,
      ),
    ),
  };
}

/** What the game keeps between visits: the best round of every level, and so its guest in the book. */
@Service()
export class HotelScores {
  private readonly state = saved(KEY, parseHotel);
  readonly best = computed(() => this.state().best);
  /** The guests who have signed, by the id of their level. */
  readonly found = computed(() => hotelLevels.flatMap(({ id }) => (id in this.best() ? [id] : [])));
  readonly saveFailed = this.state.saveFailed;

  finish(levelId: string, score: number): { best: boolean; first: boolean } {
    const { best } = this.state();
    const first = !(levelId in best);
    const better = first || best[levelId]! < score;
    if (better) this.state.set({ version: 1, best: { ...best, [levelId]: score } });
    return { best: better, first };
  }
}
