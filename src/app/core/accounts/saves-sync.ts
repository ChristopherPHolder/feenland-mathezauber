import { DOCUMENT } from '@angular/common';
import { inject, Service, signal } from '@angular/core';
import { Players } from '../players/players';
import { SaveWrites } from '../save-writes';
import {
  type AccountRecord,
  pendingDocs,
  pushed,
  readAccount,
  scanChanges,
  stashPull,
  updateAccount,
  withoutEvents,
} from './account-storage';
import { AccountsClient } from './accounts-client';

/** How long after a save the push waits for more saves. */
export const PUSH_DELAY_MS = 4000;
/** While the app is open, changes made outside `saved()` are found this often. */
export const SCAN_EVERY_MS = 60_000;
/** Retries after a failed push: 30 s, then doubling up to 10 minutes. */
const RETRY_FIRST_MS = 30_000;
const RETRY_MAX_MS = 600_000;
const MAX_EVENTS_PER_PUSH = 100;

export type FlushResult = 'done' | 'offline' | 'signed-out' | 'not-linked';

/**
 * Keeps a linked player's saves and play history in step with the server
 * (docs/architecture/players.md, "Accounts on the device"). Guests and the trial never sync.
 *
 * - **Push**: the playing player's changed `feenland.*` saves (never device keys) go out a few
 *   seconds after a save, when the page hides or closes, when the connection returns and once a
 *   minute. A failed push is kept and retried quietly.
 * - **Pull**: on log in and when switching to a player, into their inbox, which the next start
 *   merges (`bootAccounts`). The playing player also pulls once per visit, for the next start.
 */
@Service()
export class SavesSync {
  private readonly document = inject(DOCUMENT);
  private readonly players = inject(Players);
  private readonly client = inject(AccountsClient);
  private readonly writes = inject(SaveWrites);
  private timer?: ReturnType<typeof setTimeout>;
  private retryMs = RETRY_FIRST_MS;
  private running?: Promise<FlushResult>;
  private again = false;
  private started = false;
  private readonly pulls = signal(0);

  /** Starts watching saves. The app calls it once, at startup. */
  start() {
    if (this.started) return;
    this.started = true;
    const view = this.document.defaultView;
    this.writes.listen(() => this.schedule(PUSH_DELAY_MS));
    this.document.addEventListener('visibilitychange', () => {
      if (this.document.visibilityState === 'hidden') void this.flush(true);
    });
    view?.addEventListener('pagehide', () => void this.flush(true));
    view?.addEventListener('online', () => void this.flush());
    view?.setInterval(() => {
      if (this.document.visibilityState !== 'hidden') void this.flush();
    }, SCAN_EVERY_MS);
    const id = this.linkedId();
    if (id) {
      this.schedule(PUSH_DELAY_MS);
      void this.pullInto(id);
    }
  }

  /** Pushes soon. */
  schedule(delay = PUSH_DELAY_MS) {
    if (!this.linkedId()) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), delay);
  }

  /**
   * Sends the playing player's changes and finished rounds now. Resolves `done` when nothing is
   * left to send.
   */
  flush(keepalive = false): Promise<FlushResult> {
    if (this.running) {
      this.again = true;
      return this.running;
    }
    clearTimeout(this.timer);
    this.timer = undefined;
    this.running = this.send(keepalive).finally(() => {
      this.running = undefined;
      if (this.again) {
        this.again = false;
        this.schedule(0);
      }
    });
    return this.running;
  }

  /**
   * Fetches a linked player's saves from the server into their inbox, for their next start.
   * Resolves false when it could not (offline, signed out, not linked).
   */
  async pullInto(playerId: string): Promise<boolean> {
    const record = readAccount(this.local(), playerId);
    if (!record?.token) return false;
    const result = await this.client.pullSaves(record.token, record.rev);
    if (!result.ok) {
      if (result.status === 401) this.signedOut(playerId);
      return false;
    }
    const { docs, rev } = result.value;
    const kept = updateAccount(this.local(), playerId, (current) => stashPull(current, docs, rev));
    if (docs.length) this.pulls.update((count) => count + 1);
    return !!kept;
  }

  /**
   * A save of the playing player that arrived in this visit and waits for the next start, or
   * undefined. Only for saves the app never writes itself, such as a grown-up's picks. A signal
   * read: it changes when a pull brings something.
   */
  arrived(key: string): string | null | undefined {
    this.pulls();
    const id = this.linkedId();
    return id
      ? readAccount(this.local(), id)?.inbox.find((doc) => doc.key === key)?.value
      : undefined;
  }

  private async send(keepalive: boolean): Promise<FlushResult> {
    const id = this.linkedId();
    const local = this.local();
    if (!id || !local) return 'not-linked';
    let record = updateAccount(local, id, (current) => scanChanges(local, current, Date.now()));
    if (!record?.token) return record ? 'signed-out' : 'not-linked';
    const token = record.token;
    while (Object.keys(record.changed).length) {
      const docs = pendingDocs(local, record);
      const result = await this.client.pushSaves(token, docs, keepalive);
      if (!result.ok) return this.failed(id, result.status);
      // Saved again while the push was on its way: those go in the next round.
      record = updateAccount(local, id, (current) =>
        scanChanges(local, pushed(current, docs), Date.now()),
      );
      if (!record) return 'not-linked';
    }
    while (record.events.length) {
      const events = record.events.slice(0, MAX_EVENTS_PER_PUSH);
      const result = await this.client.postEvents(token, events, keepalive);
      // A round the server refuses (400) would block the queue for good: let it go.
      if (!result.ok && result.status !== 400) return this.failed(id, result.status);
      record = updateAccount(local, id, (current) => withoutEvents(current, events));
      if (!record) return 'not-linked';
    }
    this.retryMs = RETRY_FIRST_MS;
    return 'done';
  }

  private failed(id: string, status: number): FlushResult {
    if (status === 401) {
      this.signedOut(id);
      return 'signed-out';
    }
    this.schedule(this.retryMs);
    this.retryMs = Math.min(RETRY_MAX_MS, this.retryMs * 2);
    return 'offline';
  }

  /** The server no longer knows the token: keep the saves and changes, drop the token. */
  private signedOut(id: string) {
    updateAccount(this.local(), id, (current): AccountRecord => ({ ...current, token: null }));
  }

  private linkedId(): string | null {
    const player = this.players.current();
    return player?.account ? player.id : null;
  }

  private local(): Storage | undefined {
    try {
      return this.document.defaultView?.localStorage;
    } catch {
      return undefined;
    }
  }
}
