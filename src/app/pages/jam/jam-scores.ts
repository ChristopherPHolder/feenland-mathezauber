import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { jamLevels } from './jam-cards';

const KEY = 'feenland.jam.v1';

export interface JamRecord {
  readonly version: 1;
  /** Most points per level. A level that is in here has given its butterfly. */
  readonly best: Readonly<Record<string, number>>;
}
const LEVEL_IDS = jamLevels.map(({ id }) => id);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export function parseJam(value: unknown): JamRecord {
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

/** What the game keeps between visits: the best round of every level, and so its butterflies. */
@Service()
export class JamScores {
  private readonly state = saved(KEY, parseJam);
  readonly best = computed(() => this.state().best);
  /** The butterflies found, by the number of their level. */
  readonly found = computed(() =>
    LEVEL_IDS.filter((id) => id in this.best()).map((id) => Number(id.slice(4))),
  );
  readonly saveFailed = this.state.saveFailed;

  /** `stage` is the number in the level's id. */
  finish(stage: number, score: number): { best: boolean; first: boolean } {
    const levelId = `jam-${stage}`;
    const { best } = this.state();
    const first = !(levelId in best);
    const better = first || best[levelId]! < score;
    if (better) this.state.set({ version: 1, best: { ...best, [levelId]: score } });
    return { best: better, first };
  }
}
