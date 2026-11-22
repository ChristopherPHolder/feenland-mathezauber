import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';

const KEY = 'feenland.treasure-lock-scores.v1';

export function parseLockScores(value: unknown): Readonly<Record<string, number>> {
  if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1)
    return {};
  const raw = (value as { best?: unknown }).best;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw).filter(
      ([id, score]) =>
        /^treasure-lock-[1-9]\d*$/.test(id) &&
        typeof score === 'number' &&
        Number.isInteger(score) &&
        score >= 0,
    ),
  ) as Record<string, number>;
}

/** Most coins won per treasure lock level, kept apart from stars and mastery. */
@Service()
export class LockScores {
  /** Stored as `{ version: 1, best }`. */
  private readonly state = saved(KEY, (stored) => ({
    version: 1 as const,
    best: parseLockScores(stored),
  }));
  readonly best = computed(() => this.state().best);

  /** Returns true when `score` beats the stored best for `levelId`. */
  record(levelId: string, score: number): boolean {
    if ((this.best()[levelId] ?? 0) >= score) return false;
    this.state.update((state) => ({ ...state, best: { ...state.best, [levelId]: score } }));
    return true;
  }
}
