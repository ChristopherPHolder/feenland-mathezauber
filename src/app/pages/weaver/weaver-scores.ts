import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { BEAD_IDS, CLOTHS, isRow, type BeadId } from './weaver-beads';
import { weaverLevels } from './weaver-levels';

const KEY = 'feenland.weaver.v1';
const LEVEL_ID = /^weaver-([1-9]|1\d|20)$/;
/** Hooks for the child's own ribbons in the festival hall. */
export const OWN_HOOKS = 12;
/** The most rows a round weaves: seven turns and two second chances. */
const MAX_ROWS = 9;
export const MAX_DESIGN = 6;

/** A ribbon the child made on the free loom. */
export interface Design {
  readonly beads: readonly BeadId[];
  readonly mirror: boolean;
  /** Which ribbon colour, from 0. */
  readonly color: number;
}

export interface WeaverRecord {
  readonly version: 1;
  /** Most points per level. */
  readonly best: Readonly<Record<string, number>>;
  /** The blanket last woven on each level, row by row: it hangs in the festival hall. */
  readonly blankets: Readonly<Record<string, readonly string[]>>;
  readonly own: readonly Design[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

function parseDesign(value: unknown): Design | null {
  if (!isRecord(value) || !Array.isArray(value['beads'])) return null;
  const beads = value['beads'].filter((bead): bead is BeadId => BEAD_IDS.includes(bead as BeadId));
  const color = value['color'];
  if (!beads.length || beads.length > MAX_DESIGN || beads.length !== value['beads'].length)
    return null;
  return {
    beads,
    mirror: value['mirror'] === true,
    color:
      Number.isInteger(color) && (color as number) >= 0 && (color as number) < CLOTHS.length
        ? (color as number)
        : 0,
  };
}

export function parseWeaver(value: unknown): WeaverRecord {
  if (!isRecord(value) || value['version'] !== 1)
    return { version: 1, best: {}, blankets: {}, own: [] };
  const entries = (part: unknown) =>
    isRecord(part) ? Object.entries(part).filter(([id]) => LEVEL_ID.test(id)) : [];
  return {
    version: 1,
    best: Object.fromEntries(
      entries(value['best']).filter(
        (entry): entry is [string, number] =>
          Number.isInteger(entry[1]) && (entry[1] as number) >= 0,
      ),
    ),
    blankets: Object.fromEntries(
      entries(value['blankets'])
        .map(([id, rows]): [string, string[]] => [
          id,
          Array.isArray(rows) ? rows.filter(isRow).slice(0, MAX_ROWS) : [],
        ])
        .filter(([, rows]) => rows.length > 0),
    ),
    own: (Array.isArray(value['own']) ? value['own'] : [])
      .map(parseDesign)
      .filter((design): design is Design => design !== null)
      .slice(0, OWN_HOOKS),
  };
}

/**
 * What the festival hall keeps between visits: best points per level, the blanket of every level
 * made of the child's own rows, and the ribbons from the child's own loom.
 */
@Service()
export class WeaverScores {
  private readonly state = saved(KEY, parseWeaver);
  readonly best = computed(() => this.state().best);
  /** One hook per level, in the order they are played; `rows` is null while it is not woven. */
  readonly blankets = computed(() =>
    weaverLevels.map(({ id }) => ({
      stage: Number(id.slice('weaver-'.length)),
      rows: this.state().blankets[id] ?? null,
    })),
  );
  readonly woven = computed(() => this.blankets().filter(({ rows }) => rows !== null).length);
  readonly own = computed(() => this.state().own);
  readonly full = computed(() => this.own().length >= OWN_HOOKS);
  readonly saveFailed = this.state.saveFailed;

  /** Records a finished round and hangs its blanket. `first`: the level had none before. */
  finish(
    levelId: string,
    score: number,
    rows: readonly string[],
  ): { best: boolean; first: boolean } {
    const state = this.state();
    const best = (state.best[levelId] ?? 0) < score;
    const first = !state.blankets[levelId];
    this.state.set({
      ...state,
      best: best ? { ...state.best, [levelId]: score } : state.best,
      blankets: { ...state.blankets, [levelId]: rows.slice(0, MAX_ROWS) },
    });
    return { best, first };
  }

  /** Hangs an own ribbon on the next free hook; false when all are taken. */
  hang(design: Design): boolean {
    if (this.full()) return false;
    this.state.update((state) => ({ ...state, own: [...state.own, design] }));
    return true;
  }

  takeDown(index: number) {
    this.state.update((state) => ({ ...state, own: state.own.filter((_, n) => n !== index) }));
  }
}
