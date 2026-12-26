import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { isLevelOf } from '../../core/level-cards';
import { suitcaseLevels, TOTAL_STAGES } from './suitcase-cards';

const KEY = 'feenland.suitcase.v1';

export interface SuitcaseRecord {
  readonly version: 1;
  /** Most points per level. */
  readonly best: Readonly<Record<string, number>>;
  /** Levels finished at least once: each left a travel sticker on the suitcase. */
  readonly stickers: readonly string[];
  /** The longest list ever packed by heart, on any trip. */
  readonly longest: number;
}

const empty = (): SuitcaseRecord => ({ version: 1, best: {}, stickers: [], longest: 0 });

export function parseSuitcase(value: unknown): SuitcaseRecord {
  if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1)
    return empty();
  const raw = value as Record<string, unknown>;
  const best = Object.fromEntries(
    Object.entries(raw['best'] && typeof raw['best'] === 'object' ? raw['best'] : {}).filter(
      (entry): entry is [string, number] =>
        isLevelOf(suitcaseLevels, entry[0]) &&
        Number.isSafeInteger(entry[1]) &&
        (entry[1] as number) > 0,
    ),
  );
  const stickers = Array.isArray(raw['stickers'])
    ? [
        ...new Set(
          raw['stickers'].filter(
            (id): id is string => typeof id === 'string' && isLevelOf(suitcaseLevels, id),
          ),
        ),
      ]
    : [];
  const longest = raw['longest'];
  return {
    version: 1,
    best,
    stickers,
    longest:
      typeof longest === 'number' && Number.isSafeInteger(longest) && longest > 0 ? longest : 0,
  };
}

/**
 * What the suitcase remembers between visits: best points per level, the travel stickers and
 * the longest list packed by heart. Saved on the device only.
 */
@Service()
export class SuitcaseScores {
  private readonly state = saved(KEY, parseSuitcase);
  readonly best = computed(() => this.state().best);
  readonly longest = computed(() => this.state().longest);
  /** One sticker per level, by its number (level 19 is the 19th): true once it was finished. */
  readonly stuck = computed(() =>
    Array.from({ length: TOTAL_STAGES }, (_, index) =>
      this.state().stickers.includes(`suitcase-${index + 1}`),
    ),
  );
  readonly stickers = computed(() => this.state().stickers.length);

  /** Records a finished trip and says what was new about it. */
  finish(
    levelId: string,
    score: number,
    longest: number,
  ): { best: boolean; sticker: boolean; longest: boolean } {
    const state = this.state();
    const best = (state.best[levelId] ?? 0) < score;
    const sticker = !state.stickers.includes(levelId);
    const longer = longest > state.longest;
    this.state.set({
      ...state,
      best: best ? { ...state.best, [levelId]: score } : state.best,
      stickers: sticker ? [...state.stickers, levelId] : state.stickers,
      longest: longer ? longest : state.longest,
    });
    return { best, sticker, longest: longer };
  }
}
