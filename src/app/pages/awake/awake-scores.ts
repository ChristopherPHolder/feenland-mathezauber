import { computed, Service } from '@angular/core';
import { isLevelOf } from '../../core/level-cards';
import { saved } from '../../core/saved';
import { awakeLevels } from './awake-levels';

const KEY = 'feenland.awake.v1';

export interface AwakeRecord {
  readonly version: 1;
  /** Most points per level. A level that is in here has given its story. */
  readonly best: Readonly<Record<string, number>>;
}
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export function parseAwake(value: unknown): AwakeRecord {
  const best = isRecord(value) && value['version'] === 1 ? value['best'] : null;
  return {
    version: 1,
    best: Object.fromEntries(
      Object.entries(isRecord(best) ? best : {}).filter(
        (entry): entry is [string, number] =>
          isLevelOf(awakeLevels, entry[0]) &&
          Number.isInteger(entry[1]) &&
          (entry[1] as number) >= 0 &&
          (entry[1] as number) < 1e6,
      ),
    ),
  };
}

/** What the game keeps between visits: the best round of every level, and so its story. */
@Service()
export class AwakeScores {
  private readonly state = saved(KEY, parseAwake);
  readonly best = computed(() => this.state().best);
  /** The stories Flora has read, by the number of their level. */
  readonly found = computed(() =>
    awakeLevels.flatMap(({ id }) => (id in this.best() ? [+id.slice(6)] : [])),
  );
  readonly saveFailed = this.state.saveFailed;

  finish(levelId: string, score: number): { best: boolean; first: boolean } {
    const { best } = this.state();
    const first = !(levelId in best);
    const better = first || best[levelId]! < score;
    if (better) this.state.set({ version: 1, best: { ...best, [levelId]: score } });
    return { best: better, first };
  }
}
