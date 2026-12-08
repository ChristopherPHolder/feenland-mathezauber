import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';

const KEY = 'feenland.hundred-garden.v1';
const LEVEL_ID = /^garden-\d{1,2}$/;

export interface GardenSave {
  /** Most points won per level. */
  readonly best: Readonly<Record<string, number>>;
  /** Most stars won per level (1 to 3): the level's lantern in the garden. */
  readonly stars: Readonly<Record<string, number>>;
  /** Fireflies caught over every visit: the jar beside the garden. */
  readonly fireflies: number;
}

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

function levelRecord(source: unknown, most: number): Record<string, number> {
  if (!source || typeof source !== 'object' || Array.isArray(source)) return {};
  return Object.fromEntries(
    Object.entries(source).filter(
      (entry): entry is [string, number] =>
        LEVEL_ID.test(entry[0]) && isCount(entry[1]) && entry[1] <= most,
    ),
  );
}

export function parseGardenSave(value: unknown): GardenSave {
  const empty: GardenSave = { best: {}, stars: {}, fireflies: 0 };
  if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1)
    return empty;
  const raw = value as { best?: unknown; stars?: unknown; fireflies?: unknown };
  return {
    best: levelRecord(raw.best, Number.MAX_SAFE_INTEGER),
    stars: levelRecord(raw.stars, 3),
    fireflies: isCount(raw.fireflies) ? raw.fireflies : 0,
  };
}

/** Best points and stars per garden level, and the jar of fireflies caught over all visits. */
@Service()
export class GardenScores {
  /** Stored as `{ version: 1, best, stars, fireflies }`. */
  private readonly save = saved(KEY, (stored) => ({
    version: 1 as const,
    ...parseGardenSave(stored),
  }));
  readonly best = computed(() => this.save().best);
  readonly stars = computed(() => this.save().stars);
  readonly fireflies = computed(() => this.save().fireflies);

  /**
   * Records a finished round: its points, its stars and the fireflies it caught. Returns
   * whether the points are a new best.
   */
  record(levelId: string, score: number, stars: number, fireflies: number): boolean {
    const save = this.save();
    const best = (save.best[levelId] ?? 0) < score;
    const brighter = (save.stars[levelId] ?? 0) < stars;
    this.save.set({
      ...save,
      best: best ? { ...save.best, [levelId]: score } : save.best,
      stars: brighter ? { ...save.stars, [levelId]: stars } : save.stars,
      fireflies: save.fireflies + fireflies,
    });
    return best;
  }
}
