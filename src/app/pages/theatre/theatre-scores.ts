import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { isLevelOf } from '../../core/level-cards';
import { theatreLevels } from './theatre-levels';

const KEY = 'feenland.theatre.v1';

export interface TheatreRecord {
  readonly version: 1;
  /** Most points per level. */
  readonly best: Readonly<Record<string, number>>;
  /** Most stars per level finished: each hangs its poster in the foyer. */
  readonly posters: Readonly<Record<string, number>>;
}

const empty = (): TheatreRecord => ({ version: 1, best: {}, posters: {} });

/** The entries of `raw` whose key is a level and whose number is fine. */
function numbers(raw: unknown, fine: (value: number) => boolean): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw).filter(
      (entry): entry is [string, number] =>
        isLevelOf(theatreLevels, entry[0]) &&
        Number.isInteger(entry[1]) &&
        fine(entry[1] as number),
    ),
  );
}

export function parseTheatre(value: unknown): TheatreRecord {
  if (!value || typeof value !== 'object' || (value as { version?: unknown }).version !== 1)
    return empty();
  const raw = value as Partial<Record<keyof TheatreRecord, unknown>>;
  return {
    version: 1,
    best: numbers(raw.best, (score) => score >= 0),
    posters: numbers(raw.posters, (stars) => stars >= 1 && stars <= 3),
  };
}

/**
 * What the Story Theatre remembers between visits: best points per level and the posters in the
 * foyer, one per level finished, in a gold frame for three stars. Saved on the device only.
 */
@Service()
export class TheatreScores {
  private readonly state = saved(KEY, parseTheatre);
  readonly best = computed(() => this.state().best);
  /** Each level's number and the stars on its poster, in level order; 0 for an empty place. */
  readonly wall = computed(() =>
    theatreLevels.map(({ id }) => ({
      stage: Number(id.slice('theatre-'.length)),
      stars: this.state().posters[id] ?? 0,
    })),
  );
  readonly posters = computed(() => Object.keys(this.state().posters).length);

  /** Records a finished show: whether it was a new best, and whether its poster is new or gilded. */
  finish(levelId: string, score: number, stars: number) {
    const state = this.state();
    const best = (state.best[levelId] ?? 0) < score;
    const before = state.posters[levelId] ?? 0;
    this.state.set({
      ...state,
      best: best ? { ...state.best, [levelId]: score } : state.best,
      posters: stars > before ? { ...state.posters, [levelId]: stars } : state.posters,
    });
    const poster: 'new' | 'gold' | null =
      before === 0 ? 'new' : stars === 3 && before < 3 ? 'gold' : null;
    return { best, poster };
  }
}
