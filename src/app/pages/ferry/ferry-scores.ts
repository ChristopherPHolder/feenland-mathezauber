import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { ferryLevels } from './ferry-cards';
import { isPassenger, passengerOf, type PassengerId } from './ferry-passengers';

const KEY = 'feenland.ferry.v1';

export interface FerryRecord {
  readonly version: 1;
  /** Most points per level. */
  readonly best: Readonly<Record<string, number>>;
  /** Who came home with the last ferry of a level. */
  readonly passengers: readonly PassengerId[];
}

const LEVEL_IDS = ferryLevels.map(({ id }) => id);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export function parseFerry(value: unknown): FerryRecord {
  const state = isRecord(value) && value['version'] === 1 ? value : {};
  const { best, passengers } = state;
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
    passengers: Array.isArray(passengers) ? [...new Set(passengers.filter(isPassenger))] : [],
  };
}

/** What the harbour keeps between visits: best points per level, and the passengers brought home. */
@Service()
export class FerryScores {
  private readonly state = saved(KEY, parseFerry);
  readonly best = computed(() => this.state().best);
  readonly passengers = computed(() => this.state().passengers);
  readonly saveFailed = this.state.saveFailed;

  /** Records a finished round: the special passenger of this level is home. */
  finish(position: number, score: number): { best: boolean; first: boolean } {
    const levelId = LEVEL_IDS[position - 1]!;
    const who = passengerOf(Number(levelId.split('-')[1]));
    const { best, passengers } = this.state();
    const better = (best[levelId] ?? -1) < score;
    const first = !passengers.includes(who);
    this.state.set({
      version: 1,
      best: better ? { ...best, [levelId]: score } : best,
      passengers: first ? [...passengers, who] : passengers,
    });
    return { best: better, first };
  }
}
