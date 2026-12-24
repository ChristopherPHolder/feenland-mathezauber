import { DOCUMENT } from '@angular/common';
import { inject, Service } from '@angular/core';
import { findLevel, WORLD_CATALOG } from '../catalog';
import { PlayLog } from '../play-log';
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
  /** Tasks right on the first try. */
  readonly correct: number;
  /** Tasks that needed another try, each once. */
  readonly mistakes: number;
}

/**
 * The play history: every finished round. It goes into the player's own log on the device
 * (`PlayLog`), guests included, and for a linked player also to the server
 * (`POST /api/players/me/events`), queued and sent with the saves. This is not the anonymous
 * usage statistics, and the two never share an id.
 */
@Service()
export class PlayHistory {
  private readonly document = inject(DOCUMENT);
  private readonly players = inject(Players);
  private readonly sync = inject(SavesSync);
  private readonly log = inject(PlayLog);
  private readonly catalog = inject(WORLD_CATALOG, { optional: true }) ?? [];

  record(round: FinishedRound) {
    if (!LEVEL_ID.test(round.levelId)) return;
    const seconds = Math.round((round.endedAt - round.startedAt) / 1000);
    const played = {
      level: round.levelId,
      startedAt: Math.floor(round.startedAt),
      seconds: Math.min(MAX_SECONDS, Math.max(0, seconds)),
      correct: whole(round.correct),
      mistakes: whole(round.mistakes),
      stars: Math.min(3, whole(round.stars)),
    };
    this.log.add(played);
    const player = this.players.current();
    if (!player?.account) return;
    const game = findLevel(this.catalog, round.levelId)?.chapter.id ?? gameOf(round.levelId);
    if (!GAME_ID.test(game)) return;
    const event = { game, ...played };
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

function whole(value: number): number {
  return Number.isFinite(value) ? Math.min(10_000, Math.max(0, Math.round(value))) : 0;
}
