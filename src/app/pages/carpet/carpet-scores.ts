import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { carpetLevels } from './carpet-cards';
import { isDesign, designOf, type DesignId } from './carpet-designs';

const KEY = 'feenland.carpet.v1';

export interface CarpetRecord {
  readonly version: 1;
  /** Most points per level. */
  readonly best: Readonly<Record<string, number>>;
  /** The patterns of the last carpets, one per level. */
  readonly carpets: readonly DesignId[];
}

const LEVEL_IDS = carpetLevels.map(({ id }) => id);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export function parseCarpet(value: unknown): CarpetRecord {
  const state = isRecord(value) && value['version'] === 1 ? value : {};
  const { best, carpets } = state;
  return {
    version: 1,
    best: Object.fromEntries(
      Object.entries(isRecord(best) ? best : {}).filter(
        (entry): entry is [string, number] =>
          LEVEL_IDS.includes(entry[0]) &&
          Number.isInteger(entry[1]) &&
          (entry[1] as number) >= 0 &&
          (entry[1] as number) <= 1e6,
      ),
    ),
    carpets: Array.isArray(carpets) ? [...new Set(carpets.filter(isDesign))] : [],
  };
}

/** What the carpet frame keeps between visits: best points per level, and the carpets collected. */
@Service()
export class CarpetScores {
  private readonly state = saved(KEY, parseCarpet);
  readonly best = computed(() => this.state().best);
  readonly carpets = computed(() => this.state().carpets);
  readonly saveFailed = this.state.saveFailed;

  /** Records a finished round: the special carpet of this level is the child's. */
  finish(position: number, score: number): { best: boolean; first: boolean } {
    const levelId = LEVEL_IDS[position - 1]!;
    const who = designOf(Number(levelId.split('-')[1]));
    const { best, carpets } = this.state();
    const better = (best[levelId] ?? -1) < score;
    const first = !carpets.includes(who);
    this.state.set({
      version: 1,
      best: better ? { ...best, [levelId]: score } : best,
      carpets: first ? [...carpets, who] : carpets,
    });
    return { best: better, first };
  }
}
