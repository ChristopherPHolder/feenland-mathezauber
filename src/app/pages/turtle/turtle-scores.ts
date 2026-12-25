import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { TOTAL_STAGES } from './turtle-levels';

const KEY = 'feenland.turtle.v1';

export interface TurtleRecord {
  readonly version: 1;
  /** Most points per level. */
  readonly best: Readonly<Record<string, number>>;
  /** The land that brought them, as `turtle-album.ts` writes it. */
  readonly lands: Readonly<Record<string, string>>;
}

const LEVEL_IDS = Array.from({ length: TOTAL_STAGES }, (_, n) => `turtle-${n + 1}`);
/** Columns and rows, then every spot: free, a stone, or a landscape with its houses. */
const LAND = /^[3-6]x[3-6]:(?:[.o]|[mflsh][0-3]){9,36}$/;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const kept = <T>(value: unknown, fits: (one: unknown) => one is T): Record<string, T> =>
  Object.fromEntries(
    Object.entries(isRecord(value) ? value : {}).filter(
      (entry): entry is [string, T] => LEVEL_IDS.includes(entry[0]) && fits(entry[1]),
    ),
  );

export function parseTurtle(value: unknown): TurtleRecord {
  const state = isRecord(value) && value['version'] === 1 ? value : {};
  return {
    version: 1,
    best: kept(
      state['best'],
      (one): one is number =>
        Number.isInteger(one) && (one as number) >= 0 && (one as number) < 1e6,
    ),
    lands: kept(state['lands'], (one): one is string => typeof one === 'string' && LAND.test(one)),
  };
}

/** What the album keeps between visits: the best land of every level, and its points. */
@Service()
export class TurtleScores {
  private readonly state = saved(KEY, parseTurtle);
  readonly best = computed(() => this.state().best);
  readonly lands = computed(() => this.state().lands);
  readonly built = computed(() => Object.keys(this.lands()).length);
  readonly saveFailed = this.state.saveFailed;

  finish(position: number, score: number, land: string): { best: boolean; first: boolean } {
    const levelId = LEVEL_IDS[position - 1]!;
    const { best, lands } = this.state();
    const better = (best[levelId] ?? -1) < score;
    const first = !(levelId in lands);
    this.state.set({
      version: 1,
      best: better ? { ...best, [levelId]: score } : best,
      lands: better || first ? { ...lands, [levelId]: land } : lands,
    });
    return { best: better, first };
  }
}
