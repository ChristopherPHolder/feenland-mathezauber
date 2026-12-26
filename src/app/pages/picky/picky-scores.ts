import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { isLevelOf } from '../../core/level-cards';
import { pickyLevels } from './picky-cards';

const KEY = 'feenland.picky.v1';

export interface PickyRecord {
  readonly version: 1;
  /** Most points per level. A level that is in here has its animal in the book. */
  readonly best: Readonly<Record<string, number>>;
}
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export function parsePicky(value: unknown): PickyRecord {
  const best = isRecord(value) && value['version'] === 1 ? value['best'] : null;
  return {
    version: 1,
    best: Object.fromEntries(
      Object.entries(isRecord(best) ? best : {}).filter(
        (entry): entry is [string, number] =>
          isLevelOf(pickyLevels, entry[0]) &&
          Number.isInteger(entry[1]) &&
          (entry[1] as number) >= 0 &&
          (entry[1] as number) < 1e6,
      ),
    ),
  };
}

/** What the game keeps between visits: the best round of every level, and so its animal. */
@Service()
export class PickyScores {
  private readonly state = saved(KEY, parsePicky);
  readonly best = computed(() => this.state().best);
  /** The levels whose animal is in the book. */
  readonly found = computed(() => Object.keys(this.best()));
  readonly saveFailed = this.state.saveFailed;

  finish(levelId: string, score: number): { best: boolean; first: boolean } {
    const { best } = this.state();
    const first = !(levelId in best);
    const better = first || best[levelId]! < score;
    if (better) this.state.set({ version: 1, best: { ...best, [levelId]: score } });
    return { best: better, first };
  }
}
