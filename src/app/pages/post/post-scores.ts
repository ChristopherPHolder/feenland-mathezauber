import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { type Villager, VILLAGERS } from './post-village';

const KEY = 'feenland.post.v1';
const LEVEL_ID = /^post-([1-9]|1\d|20)$/;

/** Each villager's series has so many stamps. */
export const SERIES = 5;
export const ALL_STAMPS = VILLAGERS.length * SERIES;

/** One stamp: whose series, and which of its five. */
export interface Stamp {
  readonly who: Villager;
  /** 0 to 4. */
  readonly nr: number;
}

export interface PostRecord {
  readonly version: 1;
  /** Most points per level. */
  readonly best: Readonly<Record<string, number>>;
  /** How many stamps of each villager's series are in the album. */
  readonly album: Readonly<Partial<Record<Villager, number>>>;
}

const empty = (): PostRecord => ({ version: 1, best: {}, album: {} });

function numbers<K extends string>(
  raw: unknown,
  isKey: (key: string) => key is K,
  most: number,
): Partial<Record<K, number>> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw).filter(
      ([key, value]) =>
        isKey(key) &&
        Number.isInteger(value) &&
        (value as number) >= 0 &&
        (value as number) <= most,
    ),
  ) as Partial<Record<K, number>>;
}

export function parsePost(value: unknown): PostRecord {
  if (!value || typeof value !== 'object' || (value as { version?: unknown }).version !== 1)
    return empty();
  const raw = value as Partial<Record<keyof PostRecord, unknown>>;
  return {
    version: 1,
    best: numbers(raw.best, (key): key is string => LEVEL_ID.test(key), Infinity) as Record<
      string,
      number
    >,
    album: numbers(
      raw.album,
      (key): key is Villager => (VILLAGERS as readonly string[]).includes(key),
      SERIES,
    ),
  };
}

/**
 * What the Dragon Post remembers between visits: best points per level and the stamp album.
 * Everybody who gets a letter gives a stamp of their own series, until its five are together.
 * Saved on the device only.
 */
@Service()
export class PostScores {
  private readonly state = saved(KEY, parsePost);
  readonly best = computed(() => this.state().best);
  /** The album page by page: whose series, and how many of its stamps are in. */
  readonly album = computed(() =>
    VILLAGERS.map((who) => ({ who, count: this.state().album[who] ?? 0 })),
  );
  readonly stamps = computed(() => this.album().reduce((sum, { count }) => sum + count, 0));

  /** A letter came to `who`: the next stamp of their series, or null when it is complete. */
  collect(who: Villager): Stamp | null {
    const state = this.state();
    const nr = state.album[who] ?? 0;
    if (nr >= SERIES) return null;
    this.state.set({ ...state, album: { ...state.album, [who]: nr + 1 } });
    return { who, nr };
  }

  /** Records a finished round and says whether it was a new best. */
  finish(levelId: string, score: number): boolean {
    const state = this.state();
    if ((state.best[levelId] ?? 0) >= score) return false;
    this.state.set({ ...state, best: { ...state.best, [levelId]: score } });
    return true;
  }
}
