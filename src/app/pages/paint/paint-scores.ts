import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { TOTAL_STAGES } from './paint-levels';

const KEY = 'feenland.paint.v1';

export interface PaintRecord {
  readonly version: 1;
  /** Most points per level. A level that is in here has its pot in the collection. */
  readonly best: Readonly<Record<string, number>>;
  /** The level whose pot the truck is painted with. */
  readonly worn: number | null;
}
const LEVEL_IDS = Array.from({ length: TOTAL_STAGES }, (_, n) => `paint-${n + 1}`);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export function parsePaint(value: unknown): PaintRecord {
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
    worn: isRecord(value) && typeof value['worn'] === 'number' && LEVEL_IDS.includes(`paint-${value['worn']}`) ? (value['worn'] as number) : null, // prettier-ignore
  };
}

/** What the game keeps between visits: the best round of every level, and so its pot of paint. */
@Service()
export class PaintScores {
  private readonly state = saved(KEY, parsePaint);
  readonly best = computed(() => this.state().best);
  /** The pots of paint, by the number of their level. */
  readonly found = computed(() => LEVEL_IDS.flatMap((id, n) => (id in this.best() ? [n + 1] : [])));
  readonly saveFailed = this.state.saveFailed;

  /** The pot whose colour the truck has, if it is really there. */
  readonly worn = computed(() => {
    const { worn } = this.state();
    return worn !== null && this.found().includes(worn) ? worn : null;
  });
  wear(position: number) {
    this.state.set({ ...this.state(), worn: position });
  }

  finish(position: number, score: number): { best: boolean; first: boolean } {
    const levelId = LEVEL_IDS[position - 1]!;
    const { best, worn } = this.state();
    const first = !(levelId in best);
    const better = first || best[levelId]! < score;
    if (better) this.state.set({ version: 1, worn, best: { ...best, [levelId]: score } });
    return { best: better, first };
  }
}
