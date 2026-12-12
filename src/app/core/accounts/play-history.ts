import { DOCUMENT } from '@angular/common';
import { inject, Service } from '@angular/core';
import { findLevel, WORLD_CATALOG } from '../catalog';
import { Players } from '../players/players';
import { queueEvent, updateAccount } from './account-storage';
import { SavesSync } from './saves-sync';

const GAME_ID = /^[a-z0-9][a-z0-9-]{0,39}$/;
const LEVEL_ID = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/;
/** The longest round the play history accepts. */
const MAX_SECONDS = 6 * 3600;

export interface FinishedRound {
  readonly levelId: string;
  readonly stars: number;
  /** When the round began, epoch milliseconds. */
  readonly startedAt: number;
  /** When it ended, epoch milliseconds. */
  readonly endedAt: number;
  readonly correct?: number;
  readonly mistakes?: number;
}

/**
 * The play history of a linked player (`POST /api/players/me/events`): every finished round,
 * queued on the device and sent with the saves. Guests and the trial keep none. This is not the
 * anonymous usage statistics, and the two never share an id.
 */
@Service()
export class PlayHistory {
  private readonly document = inject(DOCUMENT);
  private readonly players = inject(Players);
  private readonly sync = inject(SavesSync);
  private readonly catalog = inject(WORLD_CATALOG, { optional: true }) ?? [];

  record(round: FinishedRound) {
    const player = this.players.current();
    if (!player?.account) return;
    const game = findLevel(this.catalog, round.levelId)?.chapter.id ?? gameOf(round.levelId);
    if (!GAME_ID.test(game) || !LEVEL_ID.test(round.levelId)) return;
    const seconds = Math.round((round.endedAt - round.startedAt) / 1000);
    const event = {
      game,
      level: round.levelId,
      startedAt: Math.floor(round.startedAt),
      seconds: Math.min(MAX_SECONDS, Math.max(0, seconds)),
      correct: whole(round.correct),
      mistakes: whole(round.mistakes),
      stars: Math.min(3, whole(round.stars)),
    };
    let local: Storage | undefined;
    try {
      local = this.document.defaultView?.localStorage;
    } catch {
      return;
    }
    if (updateAccount(local, player.id, (current) => queueEvent(current, event))) {
      this.sync.schedule();
    }
  }
}

/** `bakery-12` → `bakery`, for levels the catalog does not list. */
function gameOf(levelId: string): string {
  return levelId.replace(/-\d+$/, '');
}

function whole(value: number | undefined): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(10_000, Math.max(0, Math.round(value)))
    : 0;
}
