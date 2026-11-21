import { DOCUMENT } from '@angular/common';
import { computed, inject, Service, signal } from '@angular/core';
import { STICKERS, Visitor } from './meadow-levels';

const KEY = 'feenland.meadow.v1';

export interface MeadowRecord {
  readonly version: 1;
  /** Most points per level. */
  readonly best: Readonly<Record<string, number>>;
  /** How many of each creature the child has counted, all visits together: the field guide. */
  readonly seen: Readonly<Partial<Record<Visitor, number>>>;
}

const empty = (): MeadowRecord => ({ version: 1, best: {}, seen: {} });

export function parseMeadow(value: unknown): MeadowRecord {
  if (!value || typeof value !== 'object' || (value as { version?: unknown }).version !== 1)
    return empty();
  const raw = value as Partial<Record<keyof MeadowRecord, unknown>>;
  const best =
    raw.best && typeof raw.best === 'object' && !Array.isArray(raw.best)
      ? Object.fromEntries(
          Object.entries(raw.best).filter(
            ([id, score]) =>
              /^meadow-\d{1,2}$/.test(id) && Number.isInteger(score) && (score as number) >= 0,
          ),
        )
      : {};
  const seen =
    raw.seen && typeof raw.seen === 'object' && !Array.isArray(raw.seen)
      ? Object.fromEntries(
          Object.entries(raw.seen).filter(
            ([kind, n]) =>
              (STICKERS as readonly string[]).includes(kind) &&
              Number.isInteger(n) &&
              (n as number) > 0,
          ),
        )
      : {};
  return { version: 1, best: best as Record<string, number>, seen };
}

/**
 * What the meadow remembers between visits: best points per level and the field guide, a
 * sticker for every species the child has counted. Saved on the device only.
 */
@Service()
export class MeadowScores {
  private readonly document = inject(DOCUMENT);
  private readonly state = signal<MeadowRecord>(this.restore());
  readonly best = computed(() => this.state().best);
  readonly seen = computed(() => this.state().seen);
  readonly stickers = computed(() => STICKERS.filter((kind) => (this.state().seen[kind] ?? 0) > 0));

  /** Counts a creature for the field guide. Returns true when its sticker is new. */
  see(kind: Visitor): boolean {
    const seen = this.state().seen;
    const fresh = !seen[kind];
    this.update({ seen: { ...seen, [kind]: (seen[kind] ?? 0) + 1 } });
    return fresh;
  }

  /** Records a finished round. Returns true for a new best. */
  finish(levelId: string, score: number): boolean {
    const state = this.state();
    if ((state.best[levelId] ?? 0) >= score) return false;
    this.update({ best: { ...state.best, [levelId]: score } });
    return true;
  }

  private update(change: Partial<MeadowRecord>) {
    this.state.update((state) => ({ ...state, ...change }));
    try {
      this.document.defaultView?.localStorage.setItem(KEY, JSON.stringify(this.state()));
    } catch {
      /* The meadow remembers this visit only. */
    }
  }

  private restore(): MeadowRecord {
    try {
      return parseMeadow(
        JSON.parse(this.document.defaultView?.localStorage.getItem(KEY) ?? 'null'),
      );
    } catch {
      return empty();
    }
  }
}
