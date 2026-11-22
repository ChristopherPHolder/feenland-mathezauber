import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { HatId, isHatId, parseBestScores } from './crocodile-score';
const KEY = 'feenland.crocodile-scores.v1';
/** Best points per crocodile level and the hat Kiki wears. Kept apart from earned stars. */
@Service()
export class CrocodileScores {
  /** Stored as `{ version: 1, best, worn }`; saves from before hats could be picked have no `worn`. */
  private readonly state = saved(KEY, (stored) => ({
    version: 1 as const,
    best: parseBestScores(stored),
    worn: parseWorn(stored),
  }));
  readonly best = computed(() => this.state().best);
  /** The hat the child picked in the wardrobe, or null to wear the newest one. */
  readonly worn = computed(() => this.state().worn);
  readonly saveFailed = this.state.saveFailed;
  /** Returns true when `score` beats the stored best for `levelId`. */
  record(levelId: string, score: number): boolean {
    if ((this.best()[levelId] ?? 0) >= score) return false;
    this.state.update((state) => ({ ...state, best: { ...state.best, [levelId]: score } }));
    return true;
  }
  wear(hat: HatId) {
    if (this.worn() !== hat) this.state.update((state) => ({ ...state, worn: hat }));
  }
}
function parseWorn(stored: unknown): HatId | null {
  const worn = stored && typeof stored === 'object' ? (stored as { worn?: unknown }).worn : null;
  return isHatId(worn) ? worn : null;
}
