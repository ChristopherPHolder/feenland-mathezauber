import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { diveStages } from './dive-levels';
import { creatureOf, isCreature, type CreatureId } from './dive-creatures';

const KEY = 'feenland.dive.v1';

export interface DiveRecord {
  readonly version: 1;
  /** Most points per level. */
  readonly best: Readonly<Record<string, number>>;
  /** The animals at the end of the levels, one per level. */
  readonly creatures: readonly CreatureId[];
}

const LEVEL_IDS = diveStages.map(({ stage }) => `dive-${stage}`);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export function parseDive(value: unknown): DiveRecord {
  const state = isRecord(value) && value['version'] === 1 ? value : {};
  const { best, creatures } = state;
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
    creatures: Array.isArray(creatures) ? [...new Set(creatures.filter(isCreature))] : [],
  };
}

/** What the logbook keeps between visits: best points per level, and the animals found. */
@Service()
export class DiveScores {
  private readonly state = saved(KEY, parseDive);
  readonly best = computed(() => this.state().best);
  readonly creatures = computed(() => this.state().creatures);
  readonly saveFailed = this.state.saveFailed;

  /** Records a finished round: the animal of this level is in the logbook. */
  finish(position: number, score: number): { best: boolean; first: boolean } {
    const levelId = LEVEL_IDS[position - 1]!;
    const who = creatureOf(position);
    const { best, creatures } = this.state();
    const better = (best[levelId] ?? -1) < score;
    const first = !creatures.includes(who);
    this.state.set({
      version: 1,
      best: better ? { ...best, [levelId]: score } : best,
      creatures: first ? [...creatures, who] : creatures,
    });
    return { best: better, first };
  }
}
