import { DOCUMENT } from '@angular/common';
import { computed, inject, Service, signal } from '@angular/core';
import type { GlassArt } from './glass-frame';

const KEY = 'feenland.glass.v1';
const LEVEL = /^glass-\d{1,2}$/;

export interface GlassRecord {
  readonly version: 1;
  /** Most points per level. */
  readonly best: Readonly<Record<string, number>>;
  /** The showpiece of each level finished, hanging in the workshop gallery. */
  readonly gallery: Readonly<Record<string, GlassArt>>;
  /** Windows and towers made, all levels together. */
  readonly made: number;
}

const empty = (): GlassRecord => ({ version: 1, best: {}, gallery: {}, made: 0 });

const isNumberList = (value: unknown, max: number): value is number[] =>
  Array.isArray(value) &&
  value.length <= 64 &&
  value.every((n) => Number.isInteger(n) && n >= 0 && n <= max);

/** Accepts only gallery pictures the scenes know how to draw. */
export function isArt(value: unknown): value is GlassArt {
  if (!value || typeof value !== 'object') return false;
  const art = value as Record<string, unknown>;
  if (art['kind'] === 'grid') {
    const grid = art['grid'] as Record<string, unknown> | undefined;
    return (
      !!grid &&
      Number.isInteger(grid['w']) &&
      Number.isInteger(grid['h']) &&
      isNumberList(grid['cells'], 5) &&
      (grid['cells'] as number[]).length === (grid['w'] as number) * (grid['h'] as number)
    );
  }
  if (art['kind'] === 'pieces')
    return (
      Array.isArray(art['rows']) &&
      art['rows'].every((row) => typeof row === 'string' && /^[#.LJF7]{1,8}$/.test(row)) &&
      Array.isArray(art['pieces']) &&
      art['pieces'].length <= 8 &&
      art['pieces'].every(
        (piece: Record<string, unknown>) =>
          ['square', 'small', 'medium', 'big', 'para', 'rect'].includes(piece['kind'] as string) &&
          Number.isInteger(piece['x']) &&
          Number.isInteger(piece['y']) &&
          !!piece['pose'],
      )
    );
  if (art['kind'] === 'tower') {
    const tower = art['tower'] as Record<string, unknown> | undefined;
    return (
      !!tower &&
      Number.isInteger(tower['w']) &&
      Number.isInteger(tower['d']) &&
      isNumberList(tower['heights'], 4)
    );
  }
  return false;
}

export function parseGlass(value: unknown): GlassRecord {
  if (!value || typeof value !== 'object' || (value as { version?: unknown }).version !== 1)
    return empty();
  const raw = value as Partial<Record<keyof GlassRecord, unknown>>;
  const record = (input: unknown) =>
    input && typeof input === 'object' && !Array.isArray(input)
      ? Object.entries(input).filter(([id]) => LEVEL.test(id))
      : [];
  const best = Object.fromEntries(
    record(raw.best).filter(([, score]) => Number.isInteger(score) && (score as number) >= 0),
  ) as Record<string, number>;
  const gallery = Object.fromEntries(record(raw.gallery).filter(([, art]) => isArt(art))) as Record<
    string,
    GlassArt
  >;
  const made = Number.isInteger(raw.made) && (raw.made as number) >= 0 ? (raw.made as number) : 0;
  return { version: 1, best, gallery, made };
}

/**
 * What the workshop remembers between visits: best points per level, the gallery of
 * showpieces, and how many windows and towers the child has made. Saved on the device only.
 */
@Service()
export class GlassScores {
  private readonly document = inject(DOCUMENT);
  private readonly state = signal<GlassRecord>(this.restore());
  readonly best = computed(() => this.state().best);
  readonly made = computed(() => this.state().made);
  /** The gallery in level order. */
  readonly gallery = computed(() =>
    Object.entries(this.state().gallery)
      .sort(([a], [b]) => Number(a.slice(6)) - Number(b.slice(6)))
      .map(([level, art]) => ({ level, art })),
  );

  /** One more window or tower made. */
  make() {
    this.update({ made: this.state().made + 1 });
  }

  /** Records a finished commission. Returns whether it was a new best. */
  finish(levelId: string, score: number, showpiece: GlassArt | null): { best: boolean } {
    const state = this.state();
    const best = (state.best[levelId] ?? 0) < score;
    this.update({
      best: best ? { ...state.best, [levelId]: score } : state.best,
      gallery: showpiece ? { ...state.gallery, [levelId]: showpiece } : state.gallery,
    });
    return { best };
  }

  private update(change: Partial<GlassRecord>) {
    this.state.update((state) => ({ ...state, ...change }));
    try {
      this.document.defaultView?.localStorage.setItem(KEY, JSON.stringify(this.state()));
    } catch {
      /* The workshop remembers this visit only. */
    }
  }

  private restore(): GlassRecord {
    try {
      return parseGlass(JSON.parse(this.document.defaultView?.localStorage.getItem(KEY) ?? 'null'));
    } catch {
      return empty();
    }
  }
}
