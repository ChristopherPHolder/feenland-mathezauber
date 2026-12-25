import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { TOTAL_STAGES } from './planets-levels';

const KEY = 'feenland.planets.v1';

export interface PlanetsRecord {
  readonly version: 1;
  /** Most points per level. A level that is in here has given its card. */
  readonly best: Readonly<Record<string, number>>;
}
const LEVEL_IDS = Array.from({ length: TOTAL_STAGES }, (_, n) => `planets-${n + 1}`);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export function parsePlanets(value: unknown): PlanetsRecord {
  const best = isRecord(value) && value['version'] === 1 ? value['best'] : null;
  return {
    version: 1,
    best: Object.fromEntries(
      Object.entries(isRecord(best) ? best : {}).filter(
        (entry): entry is [string, number] =>
          LEVEL_IDS.includes(entry[0]) &&
          Number.isInteger(entry[1]) &&
          (entry[1] as number) >= 0 &&
          (entry[1] as number) < 1e6,
      ),
    ),
  };
}

/** What the game keeps between visits: the best round of every level, and so its space card. */
@Service()
export class PlanetsScores {
  private readonly state = saved(KEY, parsePlanets);
  readonly best = computed(() => this.state().best);
  /** The space cards found, by the number of their level. */
  readonly found = computed(() => LEVEL_IDS.flatMap((id, n) => (id in this.best() ? [n + 1] : [])));
  readonly saveFailed = this.state.saveFailed;

  finish(position: number, score: number): { best: boolean; first: boolean } {
    const levelId = LEVEL_IDS[position - 1]!;
    const { best } = this.state();
    const first = !(levelId in best);
    const better = first || best[levelId]! < score;
    if (better) this.state.set({ version: 1, best: { ...best, [levelId]: score } });
    return { best: better, first };
  }
}
