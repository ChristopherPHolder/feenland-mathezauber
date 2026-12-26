import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';

const KEY = 'feenland.duel-scores.v1';
const LEVEL_ID = /^dragon-duel-(?:[1-9]|1\d|20)$/;

/** The best won duel against one sprite. */
export interface DuelBest {
  readonly points: number;
  /** Hearts the dragon still had at the end; 0 when the sprite never zapped. */
  readonly hearts: number;
  readonly criticals: number;
}

export interface DuelSave {
  /** The best duel per level, by points. */
  readonly best: Readonly<Record<string, DuelBest>>;
  /** Stars of the best won rematch per level. */
  readonly rematch: Readonly<Record<string, number>>;
}

/** What one won duel adds to the save. */
export interface DuelResult extends DuelBest {
  readonly stars: number;
  readonly rematch: boolean;
}

const isCount = (value: unknown, max = Infinity): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max;

const entries = (source: unknown): [string, unknown][] =>
  source && typeof source === 'object' && !Array.isArray(source)
    ? Object.entries(source).filter(([id]) => LEVEL_ID.test(id))
    : [];

/** Reads a stored save; anything damaged or unknown is left out, never thrown. */
export function parseDuelSave(value: unknown): DuelSave {
  if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1)
    return { best: {}, rematch: {} };
  const raw = value as { best?: unknown; rematch?: unknown };
  const best: Record<string, DuelBest> = {};
  for (const [id, entry] of entries(raw.best)) {
    if (!entry || typeof entry !== 'object') continue;
    const { points, hearts, criticals } = entry as Record<string, unknown>;
    if (isCount(points) && isCount(hearts, 3) && isCount(criticals))
      best[id] = { points, hearts, criticals };
  }
  const rematch: Record<string, number> = {};
  for (const [id, stars] of entries(raw.rematch))
    if (isCount(stars, 3) && stars > 0) rematch[id] = stars;
  return { best, rematch };
}

/** Adds a won duel: a new best by points replaces the old one, a rematch keeps its best stars. */
export function recordDuel(
  save: DuelSave,
  levelId: string,
  result: DuelResult,
): { save: DuelSave; best: boolean } {
  const best = (save.best[levelId]?.points ?? 0) < result.points;
  const { points, hearts, criticals } = result;
  return {
    best,
    save: {
      best: best ? { ...save.best, [levelId]: { points, hearts, criticals } } : save.best,
      rematch:
        result.rematch && (save.rematch[levelId] ?? 0) < result.stars
          ? { ...save.rematch, [levelId]: result.stars }
          : save.rematch,
    },
  };
}

/**
 * Dragon Duels' own records on this device: the best duel per sprite for the hub and the
 * intro, and the rematches won for the sprite book. Stars per level live in the progress save.
 */
@Service()
export class DuelScores {
  /** Stored as `{ version: 1, best, rematch }`. */
  private readonly save = saved(KEY, (stored) => ({
    version: 1 as const,
    ...parseDuelSave(stored),
  }));
  readonly saveFailed = this.save.saveFailed;
  readonly duels = computed(() => this.save().best);
  readonly rematches = computed(() => this.save().rematch);
  /** Best points per level, for the games hub. */
  readonly best = computed(() =>
    Object.fromEntries(Object.entries(this.save().best).map(([id, best]) => [id, best.points])),
  );

  /** Records a won duel; returns whether it is a new best. */
  record(levelId: string, result: DuelResult): boolean {
    const { save, best } = recordDuel(this.save(), levelId, result);
    this.save.set({ version: 1, ...save });
    return best;
  }
}
