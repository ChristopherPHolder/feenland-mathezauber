import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { pastureStages } from './pasture-levels';

const KEY = 'feenland.pasture.v1';

/** The meadow a child built for the last dragon of a level. It stands on the hillside. */
export interface Meadow {
  readonly cols: number;
  readonly rows: number;
  /** The tiles of its own small grid, `row * cols + col`. */
  readonly cells: readonly number[];
  /** Who lives there. */
  readonly dragon: string;
}
export interface PastureRecord {
  readonly version: 1;
  /** Most points per level. */
  readonly best: Readonly<Record<string, number>>;
  readonly meadows: Readonly<Record<string, Meadow>>;
}

const LEVEL_IDS = pastureStages.map(({ stage }) => `pasture-${stage}`);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const isCount = (value: unknown, most: number): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) <= most;

function parseMeadow(value: unknown): Meadow | null {
  if (!isRecord(value)) return null;
  const { cols, rows, cells, dragon } = value;
  if (!isCount(cols, 6) || !isCount(rows, 6) || !cols || !rows) return null;
  if (!Array.isArray(cells) || typeof dragon !== 'string' || dragon.length > 40) return null;
  const grass = [...new Set(cells)].filter((cell) => isCount(cell, cols * rows - 1));
  return grass.length && grass.length === cells.length
    ? { cols, rows, cells: grass, dragon }
    : null;
}

export function parsePasture(value: unknown): PastureRecord {
  const state = isRecord(value) && value['version'] === 1 ? value : {};
  const entries = (of: unknown) =>
    Object.entries(isRecord(of) ? of : {}).filter(([id]) => LEVEL_IDS.includes(id));
  return {
    version: 1,
    best: Object.fromEntries(
      entries(state['best']).filter((entry): entry is [string, number] => isCount(entry[1], 1e6)),
    ),
    meadows: Object.fromEntries(
      entries(state['meadows']).flatMap(([id, one]) => {
        const meadow = parseMeadow(one);
        return meadow ? [[id, meadow] as const] : [];
      }),
    ),
  };
}

/** What the hillside keeps between visits: best points per level, and the meadows built there. */
@Service()
export class PastureScores {
  private readonly state = saved(KEY, parsePasture);
  readonly best = computed(() => this.state().best);
  readonly meadows = computed(() => this.state().meadows);
  /** How many levels have a meadow on the hill. */
  readonly built = computed(() => LEVEL_IDS.filter((id) => id in this.meadows()).length);
  readonly saveFailed = this.state.saveFailed;

  /** Records a finished round; its last meadow takes the level's place on the hillside. */
  finish(levelId: string, score: number, meadow: Meadow): { best: boolean; first: boolean } {
    const { best, meadows } = this.state();
    const better = (best[levelId] ?? -1) < score;
    this.state.set({
      version: 1,
      best: better ? { ...best, [levelId]: score } : best,
      meadows: { ...meadows, [levelId]: meadow },
    });
    return { best: better, first: !(levelId in meadows) };
  }
}
