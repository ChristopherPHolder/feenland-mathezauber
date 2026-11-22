import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';

const KEY = 'feenland.gondola-scores.v1';
const LEVEL_ID = /^gondola-\d{1,2}$/;

export interface GondolaSave {
  /** Most points won per level. */
  readonly best: Readonly<Record<string, number>>;
  /** Levels finished at least once, in the order they were first finished: one building each. */
  readonly built: readonly string[];
}

export function parseGondolaSave(value: unknown): GondolaSave {
  const empty: GondolaSave = { best: {}, built: [] };
  if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1)
    return empty;
  const raw = value as { best?: unknown; built?: unknown };
  const best =
    raw.best && typeof raw.best === 'object' && !Array.isArray(raw.best)
      ? (Object.fromEntries(
          Object.entries(raw.best).filter(
            ([id, score]) =>
              LEVEL_ID.test(id) &&
              typeof score === 'number' &&
              Number.isInteger(score) &&
              score >= 0,
          ),
        ) as Record<string, number>)
      : {};
  const built = Array.isArray(raw.built)
    ? [
        ...new Set(
          raw.built.filter((id): id is string => typeof id === 'string' && LEVEL_ID.test(id)),
        ),
      ]
    : [];
  return { best, built };
}

/** Best points per gondola level and the summit village the finished levels have built. */
@Service()
export class GondolaScores {
  /** Stored as `{ version: 1, best, built }`. */
  private readonly save = saved(KEY, (stored) => ({
    version: 1 as const,
    ...parseGondolaSave(stored),
  }));
  readonly best = computed(() => this.save().best);
  /** Buildings in the summit village: one per level finished at least once. */
  readonly village = computed(() => this.save().built.length);
  /** The finished levels, in the order their buildings went up. */
  readonly built = computed(() => this.save().built);

  /**
   * Records a finished round. Returns whether the score is a new best and whether the level
   * added a new building to the village (its first finish).
   */
  record(levelId: string, score: number): { best: boolean; building: number | null } {
    const save = this.save();
    const best = (save.best[levelId] ?? 0) < score;
    const fresh = !save.built.includes(levelId);
    if (!best && !fresh) return { best: false, building: null };
    this.save.set({
      ...save,
      best: best ? { ...save.best, [levelId]: score } : save.best,
      built: fresh ? [...save.built, levelId] : save.built,
    });
    return { best, building: fresh ? this.save().built.length : null };
  }
}
