import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { ALL_CONSTELLATIONS, parseStarPace, StarPace } from './star-levels';
import type { ConstellationId } from './star-constellations';

const KEY = 'feenland.star-scores.v1';
const PACE_KEY = 'feenland.star-pace.v1';

export interface StarRecords {
  readonly best: Readonly<Record<string, number>>;
  readonly constellations: readonly ConstellationId[];
}

export function parseStarRecords(value: unknown): StarRecords {
  const empty: StarRecords = { best: {}, constellations: [] };
  if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1)
    return empty;
  const raw = (value as { best?: unknown }).best;
  const best =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (Object.fromEntries(
          Object.entries(raw).filter(
            ([id, score]) =>
              /^star-catcher-\d{1,2}$/.test(id) &&
              typeof score === 'number' &&
              Number.isInteger(score) &&
              score >= 0,
          ),
        ) as Record<string, number>)
      : {};
  const list = (value as { constellations?: unknown }).constellations;
  const constellations = Array.isArray(list)
    ? ALL_CONSTELLATIONS.filter((id) => list.includes(id))
    : [];
  return { best, constellations };
}

/**
 * The star catcher's keepsakes: the most points per level, the constellations already drawn
 * (they stay in the sky and fill the collection), and the remembered falling pace. Kept apart
 * from stars and mastery; bad or missing storage simply starts empty.
 */
@Service()
export class StarScores {
  /** Stored as `{ version: 1, best, constellations }`. */
  private readonly records = saved(KEY, (stored) => ({
    version: 1 as const,
    ...parseStarRecords(stored),
  }));
  /** Stored as the pace id in plain text. */
  private readonly savedPace = saved(PACE_KEY, parseStarPace, { format: 'text' });
  readonly best = computed(() => this.records().best);
  readonly constellations = computed(() => this.records().constellations);

  /** Returns true when `score` beats the stored best for `levelId`. */
  record(levelId: string, score: number): boolean {
    if ((this.best()[levelId] ?? 0) >= score) return false;
    this.records.update((records) => ({ ...records, best: { ...records.best, [levelId]: score } }));
    return true;
  }

  /** Puts a finished constellation in the sky for good. */
  draw(id: ConstellationId) {
    if (this.constellations().includes(id)) return;
    this.records.update((records) => ({
      ...records,
      constellations: ALL_CONSTELLATIONS.filter(
        (c) => c === id || records.constellations.includes(c),
      ),
    }));
  }

  pace(): StarPace {
    return this.savedPace();
  }

  rememberPace(pace: StarPace) {
    this.savedPace.set(pace);
  }
}
