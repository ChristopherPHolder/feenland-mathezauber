import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';

const KEY = 'feenland.express.v1';
const LEVEL_ID = /^express-([1-9]|1\d|20)$/;

/** The child's own railway line has so many pieces, from the first station to the terminus. */
export const LINE_PIECES = 24;

export interface ExpressRecord {
  readonly version: 1;
  /** Most points per level. */
  readonly best: Readonly<Record<string, number>>;
  /** How many pieces of the line are built. */
  readonly line: number;
}

const empty = (): ExpressRecord => ({ version: 1, best: {}, line: 0 });
const isCount = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 0;

export function parseExpress(value: unknown): ExpressRecord {
  if (!value || typeof value !== 'object' || (value as { version?: unknown }).version !== 1)
    return empty();
  const { best, line } = value as { best?: unknown; line?: unknown };
  return {
    version: 1,
    best:
      best && typeof best === 'object' && !Array.isArray(best)
        ? Object.fromEntries(
            Object.entries(best).filter(([id, points]) => LEVEL_ID.test(id) && isCount(points)),
          )
        : {},
    line: isCount(line) ? Math.min(LINE_PIECES, line) : 0,
  };
}

/** What a finished journey brought. */
export interface Arrival {
  readonly best: boolean;
  /** The new pieces of the line, by number from 0. */
  readonly pieces: readonly number[];
}

/**
 * What the Riddle Express remembers between visits: best points per level, and the railway line
 * the child builds. Each journey adds a piece, a journey with three stars two. Saved on the
 * device only.
 */
@Service()
export class ExpressScores {
  private readonly state = saved(KEY, parseExpress);
  readonly best = computed(() => this.state().best);
  readonly line = computed(() => this.state().line);

  finish(levelId: string, score: number, stars: number): Arrival {
    const { best, line } = this.state();
    const better = score > (best[levelId] ?? 0);
    const next = Math.min(LINE_PIECES, line + (stars === 3 ? 2 : 1));
    this.state.set({
      version: 1,
      best: better ? { ...best, [levelId]: score } : best,
      line: next,
    });
    return { best: better, pieces: Array.from({ length: next - line }, (_, n) => line + n) };
  }
}
