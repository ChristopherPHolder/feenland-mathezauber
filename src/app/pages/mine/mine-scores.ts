import { DOCUMENT } from '@angular/common';
import { computed, inject, Service, signal } from '@angular/core';
import { TREASURES, TreasureKind } from './mine-math';

const KEY = 'feenland.mine-scores.v1';
const LEVEL_ID = /^mine-\d{1,2}$/;

export interface MineSave {
  /** Most points won per level. */
  readonly best: Readonly<Record<string, number>>;
  /** How many of each treasure the child has made: Moss's treasure room. */
  readonly room: Readonly<Partial<Record<TreasureKind, number>>>;
}

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

export function parseMineSave(value: unknown): MineSave {
  const empty: MineSave = { best: {}, room: {} };
  if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1)
    return empty;
  const raw = value as { best?: unknown; room?: unknown };
  const record = (source: unknown, key: (id: string) => boolean) =>
    source && typeof source === 'object' && !Array.isArray(source)
      ? Object.fromEntries(
          Object.entries(source).filter(([id, count]) => key(id) && isCount(count)),
        )
      : {};
  return {
    best: record(raw.best, (id) => LEVEL_ID.test(id)),
    room: record(raw.room, (id) => (TREASURES as readonly string[]).includes(id)),
  };
}

/** Best points per mine level and Moss's treasure room, which fills up over visits. */
@Service()
export class MineScores {
  private readonly document = inject(DOCUMENT);
  private readonly save = signal<MineSave>(this.restore());
  readonly best = computed(() => this.save().best);
  readonly room = computed(() => this.save().room);
  /** Every treasure ever made, all kinds together. */
  readonly made = computed(() =>
    Object.values(this.save().room).reduce((sum, count) => sum + (count ?? 0), 0),
  );

  /**
   * Records a finished shift: its score and the treasures it made. Returns whether the score is
   * a new best and which kinds of treasure are new in the room.
   */
  record(
    levelId: string,
    score: number,
    made: readonly TreasureKind[],
  ): { best: boolean; fresh: TreasureKind[] } {
    const save = this.save();
    const best = (save.best[levelId] ?? 0) < score;
    const fresh = [...new Set(made)].filter((kind) => !save.room[kind]);
    const room = { ...save.room };
    for (const kind of made) room[kind] = (room[kind] ?? 0) + 1;
    this.save.set({ best: best ? { ...save.best, [levelId]: score } : save.best, room });
    try {
      this.document.defaultView?.localStorage.setItem(
        KEY,
        JSON.stringify({ version: 1, ...this.save() }),
      );
    } catch {
      /* The room stays full for this visit. */
    }
    return { best, fresh };
  }

  private restore(): MineSave {
    try {
      return parseMineSave(
        JSON.parse(this.document.defaultView?.localStorage.getItem(KEY) ?? 'null'),
      );
    } catch {
      return { best: {}, room: {} };
    }
  }
}
