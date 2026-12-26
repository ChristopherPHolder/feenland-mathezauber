import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { isLevelOf } from '../../core/level-cards';
import { bridgeLevels, TOTAL_STAGES } from './bridge-cards';

const KEY = 'feenland.bridge.v1';

export interface BridgeRecord {
  readonly version: 1;
  /** Most points per level. */
  readonly best: Readonly<Record<string, number>>;
  /** Levels finished at least once: each lights a lantern on the lodge. */
  readonly lanterns: readonly string[];
}

const empty = (): BridgeRecord => ({ version: 1, best: {}, lanterns: [] });

export function parseBridge(value: unknown): BridgeRecord {
  if (!value || typeof value !== 'object' || (value as { version?: unknown }).version !== 1)
    return empty();
  const raw = value as Partial<Record<keyof BridgeRecord, unknown>>;
  const best =
    raw.best && typeof raw.best === 'object' && !Array.isArray(raw.best)
      ? Object.fromEntries(
          Object.entries(raw.best).filter(
            ([id, score]) =>
              isLevelOf(bridgeLevels, id) && Number.isInteger(score) && (score as number) >= 0,
          ),
        )
      : {};
  const lanterns = Array.isArray(raw.lanterns)
    ? [
        ...new Set(
          raw.lanterns.filter(
            (id): id is string => typeof id === 'string' && isLevelOf(bridgeLevels, id),
          ),
        ),
      ]
    : [];
  return { version: 1, best: best as Record<string, number>, lanterns };
}

/**
 * What Benno's bridge remembers between visits: best points per level and the lanterns on the
 * lodge. Saved on the device only.
 */
@Service()
export class BridgeScores {
  private readonly state = saved(KEY, parseBridge);
  readonly best = computed(() => this.state().best);
  /** One lantern per level, in level order: true once that level was finished. */
  readonly lit = computed(() =>
    Array.from({ length: TOTAL_STAGES }, (_, index) =>
      this.state().lanterns.includes(`bridge-${index + 1}`),
    ),
  );
  readonly lanterns = computed(() => this.state().lanterns.length);

  /** Records a finished round. Returns whether it was a new best and whether a lantern was lit. */
  finish(levelId: string, score: number): { best: boolean; lantern: boolean } {
    const state = this.state();
    const best = (state.best[levelId] ?? 0) < score;
    const lantern = !state.lanterns.includes(levelId);
    this.state.set({
      ...state,
      best: best ? { ...state.best, [levelId]: score } : state.best,
      lanterns: lantern ? [...state.lanterns, levelId] : state.lanterns,
    });
    return { best, lantern };
  }
}
