import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import type { Fact } from './bakery-levels';
import { boardIndex } from './bakery-frame';

const KEY = 'feenland.bakery.v1';

export interface BakeryRecord {
  readonly version: 1;
  /** Most points per level. */
  readonly best: Readonly<Record<string, number>>;
  /** The menu board: 100 squares, 0 empty, 1 baked, 2 baked with a trick. */
  readonly board: readonly number[];
  /** Bakery levels finished at least once: each puts a treat in the shop window. */
  readonly treats: readonly string[];
}

const empty = (): BakeryRecord => ({
  version: 1,
  best: {},
  board: Array.from({ length: 100 }, () => 0),
  treats: [],
});

export function parseBakery(value: unknown): BakeryRecord {
  if (!value || typeof value !== 'object' || (value as { version?: unknown }).version !== 1)
    return empty();
  const raw = value as Partial<Record<keyof BakeryRecord, unknown>>;
  const best =
    raw.best && typeof raw.best === 'object' && !Array.isArray(raw.best)
      ? Object.fromEntries(
          Object.entries(raw.best).filter(
            ([id, score]) =>
              /^bakery-\d{1,2}$/.test(id) && Number.isInteger(score) && (score as number) >= 0,
          ),
        )
      : {};
  const board =
    Array.isArray(raw.board) && raw.board.length === 100
      ? raw.board.map((n) => (n === 1 || n === 2 ? n : 0))
      : empty().board;
  const treats = Array.isArray(raw.treats)
    ? raw.treats.filter((id): id is string => typeof id === 'string' && /^bakery-\d{1,2}$/.test(id))
    : [];
  return { version: 1, best: best as Record<string, number>, board, treats };
}

/**
 * What the bakery remembers between visits: best points, the menu board and the shop window.
 * Trays to rehearse are in `FactMemory`, shared with the other games. Saved on the device only.
 */
@Service()
export class BakeryScores {
  private readonly state = saved(KEY, parseBakery);
  readonly best = computed(() => this.state().best);
  readonly board = computed(() => this.state().board);
  readonly treats = computed(() => this.state().treats.length);
  readonly baked = computed(() => this.state().board.filter((n) => n > 0).length);

  /**
   * Fills the menu board for a fact the child baked or named, with its turnaround (same
   * cookies). Returns how many squares were new.
   */
  bake(fact: Fact, star = false): number {
    let fresh = 0;
    const board = [...this.state().board];
    for (const [rows, cols] of [
      [fact.rows, fact.cols],
      [fact.cols, fact.rows],
    ]) {
      // The board is the ten times tables: a giant tray has no square on it.
      if (rows > 10 || cols > 10) continue;
      const index = boardIndex(rows, cols);
      if (!board[index]) fresh++;
      board[index] = Math.max(board[index], star ? 2 : 1);
    }
    this.state.update((state) => ({ ...state, board }));
    return fresh;
  }

  /** Records a finished round. Returns true for a new best and whether a treat was added. */
  finish(levelId: string, score: number): { best: boolean; treat: boolean } {
    const state = this.state();
    const best = (state.best[levelId] ?? 0) < score;
    const treat = !state.treats.includes(levelId);
    this.state.set({
      ...state,
      best: best ? { ...state.best, [levelId]: score } : state.best,
      treats: treat ? [...state.treats, levelId] : state.treats,
    });
    return { best, treat };
  }
}
