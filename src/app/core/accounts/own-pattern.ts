import { DOCUMENT } from '@angular/common';
import { inject, Service } from '@angular/core';
import { Players } from '../players/players';
import { readAccount } from './account-storage';
import { AccountsClient } from './accounts-client';
import type { Pattern } from './pattern-lock';

export type PatternChangeOutcome =
  | { readonly kind: 'ok' }
  /** The current pattern was not right (it counts towards the lockout). */
  | { readonly kind: 'wrong' }
  | { readonly kind: 'locked'; readonly seconds: number }
  | { readonly kind: 'offline' }
  | { readonly kind: 'failed' };

/**
 * A child changes their own pattern lock (issue #603): the one they have now, then the new one.
 * The server checks the current pattern like a login, lockout included.
 */
@Service()
export class OwnPattern {
  private readonly document = inject(DOCUMENT);
  private readonly players = inject(Players);
  private readonly client = inject(AccountsClient);

  async change(current: Pattern, next: Pattern): Promise<PatternChangeOutcome> {
    const player = this.players.current();
    const token = player?.account ? readAccount(this.local(), player.id)?.token : null;
    if (!token) return { kind: 'failed' };
    const result = await this.client.changePattern(token, current, next);
    if (result.ok) return { kind: 'ok' };
    if (result.status === 403) return { kind: 'wrong' };
    if (result.status === 429) return { kind: 'locked', seconds: result.retryAfter ?? 900 };
    return { kind: result.status === 0 ? 'offline' : 'failed' };
  }

  private local(): Storage | undefined {
    try {
      return this.document.defaultView?.localStorage;
    } catch {
      return undefined;
    }
  }
}
