import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { FAIR_PARTS, type FairPart } from './fair-things';
import { fairStages } from './fair-stages';

const KEY = 'feenland.fair.v1';

export interface FairRecord {
  readonly version: 1;
  /** Most points per level. A level with an entry has been finished: its lights are on. */
  readonly best: Readonly<Record<string, number>>;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const LEVEL_IDS = fairStages.map(({ stage }) => `fair-${stage}`);
const partOf = (stage: number): FairPart => FAIR_PARTS[stage - 1];
/** The parts in the order their levels are played. */
export const PARK_ORDER: readonly FairPart[] = fairStages.map(({ stage }) => partOf(stage));

export function parseFair(value: unknown): FairRecord {
  const best = isRecord(value) && value['version'] === 1 ? value['best'] : null;
  return {
    version: 1,
    best: Object.fromEntries(
      Object.entries(isRecord(best) ? best : {}).filter(
        (entry): entry is [string, number] =>
          LEVEL_IDS.includes(entry[0]) && Number.isInteger(entry[1]) && (entry[1] as number) >= 0,
      ),
    ),
  };
}

/** The part of the fair a level lights up. */
export const partOfLevel = (levelId: string): FairPart =>
  PARK_ORDER[Math.max(0, LEVEL_IDS.indexOf(levelId))];

/** What the fair keeps between visits: best points per level, and with them its lights. */
@Service()
export class FairScores {
  private readonly state = saved(KEY, parseFair);
  readonly best = computed(() => this.state().best);
  /** The parts whose lights are on, in the order of the levels. */
  readonly lit = computed<readonly FairPart[]>(() =>
    PARK_ORDER.filter((_, index) => LEVEL_IDS[index] in this.best()),
  );
  readonly saveFailed = this.state.saveFailed;

  /** Records a finished round. `first`: it has just switched the level's lights on. */
  finish(levelId: string, score: number): { best: boolean; first: boolean } {
    const before = this.best()[levelId];
    const best = (before ?? -1) < score;
    if (best) this.state.set({ version: 1, best: { ...this.best(), [levelId]: score } });
    return { best, first: before === undefined };
  }
}
