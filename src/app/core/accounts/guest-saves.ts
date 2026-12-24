import {
  isSyncedKey,
  packSaves,
  type PlayerProfile,
  readBundle,
  TRIAL,
} from '../players/player-storage';
import { SAVE_KEY_PATTERN } from './accounts-api';
import type { AccountsClient } from './accounts-client';

/**
 * A guest's saves on their way into an account (issue #514, "keep my progress everywhere"):
 * which guests may go, what they have saved, and the upload itself. A guest moves only whole:
 * every save it has goes up before the device treats it as linked.
 */

export interface SaveText {
  readonly key: string;
  readonly value: string;
}

/** The server's limits on one push (docs/architecture/accounts.md, "Sync"). */
export const MAX_DOCS_PER_PUSH = 200;
const MAX_PUSH_BYTES = 900_000;
const MAX_VALUE_BYTES = 256 * 1024;

/** Guests on this device: players without an account. The trial is never a player. */
export function guestsOf(players: readonly PlayerProfile[]): PlayerProfile[] {
  return players.filter((player) => !player.account && player.id !== TRIAL);
}

/** A guest made from saves older than players has no name yet: they finish that first. */
export function needsName(player: PlayerProfile): boolean {
  return !player.setUp || !player.name.trim();
}

/**
 * A guest's saves as the sync sends them: the live `feenland.*` keys while they play, otherwise
 * their bundle. Device keys and what is kept for this device only never come along.
 */
export function guestSaves(local: Storage, id: string, playing: boolean): SaveText[] {
  const bundle = playing ? packSaves(local) : readBundle(local, id);
  return Object.entries(bundle)
    .filter(([key]) => isSyncedKey(key) && SAVE_KEY_PATTERN.test(key))
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([key, value]) => ({ key, value }));
}

const bytes = (text: string) => new TextEncoder().encode(text).length;

/**
 * The saves in pushes the server takes: at most 200 each and well under 1 MB. A save larger than
 * the server keeps for one key could never sync and stays on the device only.
 */
export function pushBatches(docs: readonly SaveText[]): SaveText[][] {
  const batches: SaveText[][] = [];
  let batch: SaveText[] = [];
  let size = 0;
  for (const doc of docs) {
    const docSize = bytes(doc.key) + bytes(doc.value) + 32;
    if (bytes(doc.value) > MAX_VALUE_BYTES) continue;
    if (batch.length && (batch.length >= MAX_DOCS_PER_PUSH || size + docSize > MAX_PUSH_BYTES)) {
      batches.push(batch);
      batch = [];
      size = 0;
    }
    batch.push(doc);
    size += docSize;
  }
  if (batch.length) batches.push(batch);
  return batches;
}

export interface Upload {
  /** `done` when every save landed; otherwise what stopped it. */
  readonly status: 'done' | 'offline' | 'refused';
  /** The saves the server accepted, so the device knows they need not go again. */
  readonly sent: readonly SaveText[];
}

/** Sends a guest's saves to the account the token belongs to. */
export async function uploadSaves(
  client: AccountsClient,
  token: string,
  docs: readonly SaveText[],
): Promise<Upload> {
  const sent: SaveText[] = [];
  for (const batch of pushBatches(docs)) {
    const result = await client.pushSaves(token, batch);
    if (!result.ok) return { status: result.status === 0 ? 'offline' : 'refused', sent };
    sent.push(...batch);
  }
  return { status: 'done', sent };
}
