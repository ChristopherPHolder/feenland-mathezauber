import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { isLevelOf } from '../../core/level-cards';
import { farmLevels } from './farm-cards';

const KEY = 'feenland.farm.v1';

export interface FarmRecord {
  readonly version: 1;
  /** Most points per level. A level that is in here has given its rosette. */
  readonly best: Readonly<Record<string, number>>;
}
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export function parseFarm(value: unknown): FarmRecord {
  const best = isRecord(value) && value['version'] === 1 ? value['best'] : null;
  return {
    version: 1,
    best: Object.fromEntries(
      Object.entries(isRecord(best) ? best : {}).filter(
        (entry): entry is [string, number] =>
          isLevelOf(farmLevels, entry[0]) &&
          Number.isInteger(entry[1]) &&
          (entry[1] as number) >= 0 &&
          (entry[1] as number) < 1e6,
      ),
    ),
  };
}

/** What the game keeps between visits: the best round of every level, and so the rosettes on the wall. */
@Service()
export class FarmScores {
  private readonly state = saved(KEY, parseFarm);
  readonly best = computed(() => this.state().best);
  /** The levels whose rosette is won, in the order of the levels. */
  readonly found = computed(() => farmLevels.map(({ id }) => id).filter((id) => id in this.best()));
  readonly saveFailed = this.state.saveFailed;

  finish(levelId: string, score: number): { best: boolean; first: boolean } {
    const { best } = this.state();
    const first = !(levelId in best);
    const better = first || best[levelId]! < score;
    if (better) this.state.set({ version: 1, best: { ...best, [levelId]: score } });
    return { best: better, first };
  }
}
