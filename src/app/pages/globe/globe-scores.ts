import { computed, Service } from '@angular/core';
import { isLevelOf } from '../../core/level-cards';
import { saved } from '../../core/saved';
import { globeLevels } from './globe-levels';

const KEY = 'feenland.globe.v1';

export interface GlobeRecord {
  readonly version: 1;
  /** Most points per level. A level that is in here has given its photo. */
  readonly best: Readonly<Record<string, number>>;
}
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export function parseGlobe(value: unknown): GlobeRecord {
  const best = isRecord(value) && value['version'] === 1 ? value['best'] : null;
  return {
    version: 1,
    best: Object.fromEntries(
      Object.entries(isRecord(best) ? best : {}).filter(
        (entry): entry is [string, number] =>
          isLevelOf(globeLevels, entry[0]) &&
          Number.isInteger(entry[1]) &&
          (entry[1] as number) >= 0 &&
          (entry[1] as number) < 1e6,
      ),
    ),
  };
}

/** What the game keeps between visits: the best round of every level, and so its photo. */
@Service()
export class GlobeScores {
  private readonly state = saved(KEY, parseGlobe);
  readonly best = computed(() => this.state().best);
  /** The photos in the album, by the id of their level. */
  readonly found = computed(() => globeLevels.flatMap(({ id }) => (id in this.best() ? [id] : [])));
  readonly saveFailed = this.state.saveFailed;

  finish(levelId: string, score: number): { best: boolean; first: boolean } {
    const { best } = this.state();
    const first = !(levelId in best);
    const better = first || best[levelId]! < score;
    if (better) this.state.set({ version: 1, best: { ...best, [levelId]: score } });
    return { best: better, first };
  }
}
