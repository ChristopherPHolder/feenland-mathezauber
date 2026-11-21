import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { parseBestScores } from './crocodile-score';
const KEY = 'feenland.crocodile-scores.v1';
/** Best points per crocodile level. Kept apart from earned stars and mastery. */
@Service()
export class CrocodileScores {
  /** Stored as `{ version: 1, best }`. */
  private readonly state = saved(KEY, (stored) => ({
    version: 1 as const,
    best: parseBestScores(stored),
  }));
  readonly best = computed(() => this.state().best);
  readonly saveFailed = this.state.saveFailed;
  /** Returns true when `score` beats the stored best for `levelId`. */
  record(levelId: string, score: number): boolean {
    if ((this.best()[levelId] ?? 0) >= score) return false;
    this.state.update((state) => ({ ...state, best: { ...state.best, [levelId]: score } }));
    return true;
  }
}
