import {
  accountKey,
  isSyncedKey,
  parseAvatar,
  type PlayerRegistry,
  readRegistry,
  TRIAL,
  writeRegistry,
} from '../players/player-storage';
import type { AvatarSpec } from '../players/avatar-spec';
import { SAVE_KEY_PATTERN, type SaveDoc } from './accounts-api';
import type { PlayEventBody } from './accounts-client';

/**
 * A linked player's token and sync state, kept in the device key `feenland.device.account.<id>`
 * (docs/architecture/players.md, "Accounts on the device").
 *
 * - **Token.** One per player, in that player's own device key. Device keys never move into a
 *   bundle and never sync, and only the player who plays now has theirs read, so a token never
 *   reaches another player. Removing or logging out a player deletes the key.
 * - **Changes.** Every `feenland.*` save of the player is compared with a fingerprint of what
 *   the server last had (`synced`); a save that differs is a change (`changed`, with the time it
 *   was first seen in that form) until a push lands.
 * - **Inbox.** A pull never writes into the saves of a running app, whose stores read their
 *   value once. It lands here and is merged into the saves at the next start, before Angular
 *   boots: the newer of the server's value and an unsent change on the device wins.
 * - **Events.** Finished rounds wait here until the play history accepts them.
 */
export interface AccountRecord {
  readonly version: 1;
  readonly playerId: string;
  /** The bearer token; null once the server refused it (revoked): the child logs in again. */
  readonly token: string | null;
  /** The last save revision pulled from the server. */
  readonly rev: number;
  readonly synced: Readonly<Record<string, string>>;
  readonly changed: Readonly<Record<string, Change>>;
  readonly inbox: readonly InboxDoc[];
  readonly events: readonly PlayEventBody[];
}

export interface Change {
  /** When the save was first seen in this form, epoch milliseconds. */
  readonly at: number;
  /** Its fingerprint then, or `GONE` for a removed save. */
  readonly print: string;
}

export interface InboxDoc {
  readonly key: string;
  readonly value: string | null;
  /** When the server stored it, epoch milliseconds. */
  readonly updatedAt: number;
}

export const GONE = '-';
/** Rounds kept for the play history while offline; the oldest go first. */
export const MAX_QUEUED_EVENTS = 300;
/** A classroom device: the token that reads the class roster, and the class. */
export const CLASSROOM_KEY = 'feenland.device.classroom';

export interface ClassroomDevice {
  readonly token: string;
  readonly group: { readonly id: string; readonly name: string };
  /** The last roster seen, so the picker still shows faces without a connection. */
  readonly kids: readonly {
    readonly id: string;
    readonly name: string;
    readonly username: string;
    readonly avatar: AvatarSpec | null;
  }[];
}

export function newAccountRecord(playerId: string, token: string): AccountRecord {
  return {
    version: 1,
    playerId,
    token,
    rev: 0,
    synced: {},
    changed: {},
    inbox: [],
    events: [],
  };
}

/** A short fingerprint of a save's text (FNV-1a and the length); enough to notice a change. */
export function fingerprint(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return `${(hash >>> 0).toString(36)}.${value.length.toString(36)}`;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

function parseEvents(stored: unknown): PlayEventBody[] {
  if (!Array.isArray(stored)) return [];
  return stored.filter(
    (event): event is PlayEventBody =>
      isRecord(event) &&
      typeof event['game'] === 'string' &&
      typeof event['level'] === 'string' &&
      ['startedAt', 'seconds', 'correct', 'mistakes', 'stars'].every(
        (field) => typeof event[field] === 'number',
      ),
  );
}

export function parseAccountRecord(stored: unknown, playerId: string): AccountRecord | null {
  if (!isRecord(stored) || stored['version'] !== 1 || stored['playerId'] !== playerId) return null;
  const token = stored['token'];
  const synced = isRecord(stored['synced']) ? stored['synced'] : {};
  const changed = isRecord(stored['changed']) ? stored['changed'] : {};
  return {
    version: 1,
    playerId,
    token: typeof token === 'string' && token ? token : null,
    rev: typeof stored['rev'] === 'number' && stored['rev'] >= 0 ? stored['rev'] : 0,
    synced: Object.fromEntries(
      Object.entries(synced).filter(
        (entry): entry is [string, string] => isSyncedKey(entry[0]) && typeof entry[1] === 'string',
      ),
    ),
    changed: Object.fromEntries(
      Object.entries(changed).filter(
        (entry): entry is [string, Change] =>
          isSyncedKey(entry[0]) &&
          isRecord(entry[1]) &&
          typeof entry[1]['at'] === 'number' &&
          typeof entry[1]['print'] === 'string',
      ),
    ),
    inbox: (Array.isArray(stored['inbox']) ? stored['inbox'] : []).filter(
      (doc): doc is InboxDoc =>
        isRecord(doc) &&
        typeof doc['key'] === 'string' &&
        (typeof doc['value'] === 'string' || doc['value'] === null) &&
        typeof doc['updatedAt'] === 'number',
    ),
    events: parseEvents(stored['events']),
  };
}

export function readAccount(local: Storage | undefined, playerId: string): AccountRecord | null {
  try {
    return parseAccountRecord(JSON.parse(local?.getItem(accountKey(playerId)) ?? 'null'), playerId);
  } catch {
    return null;
  }
}

export function writeAccount(local: Storage | undefined, record: AccountRecord): boolean {
  try {
    local?.setItem(accountKey(record.playerId), JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

/**
 * Reads, changes and writes a player's record in one go, so two changes never overwrite each
 * other across an `await`. Returns the record as written, or null without one.
 */
export function updateAccount(
  local: Storage | undefined,
  playerId: string,
  change: (record: AccountRecord) => AccountRecord,
): AccountRecord | null {
  const record = readAccount(local, playerId);
  if (!record) return null;
  const next = change(record);
  return writeAccount(local, next) ? next : record;
}

function playerKeys(local: Storage): string[] {
  const keys: string[] = [];
  for (let index = 0; index < local.length; index++) {
    const key = local.key(index);
    if (key !== null && isSyncedKey(key) && SAVE_KEY_PATTERN.test(key)) keys.push(key);
  }
  return keys;
}

/** Notes every save of the playing player that differs from what the server has. */
export function scanChanges(local: Storage, record: AccountRecord, now: number): AccountRecord {
  const changed: Record<string, Change> = {};
  const seen = new Set<string>();
  const note = (key: string, print: string) => {
    if (record.synced[key] === print) return;
    const before = record.changed[key];
    changed[key] = before?.print === print ? before : { at: now, print };
  };
  for (const key of playerKeys(local)) {
    seen.add(key);
    const value = local.getItem(key);
    if (value !== null) note(key, fingerprint(value));
  }
  for (const key of Object.keys(record.synced)) if (!seen.has(key)) note(key, GONE);
  return { ...record, changed };
}

/** The pushes the changes need, at most `limit` saves each, read from the playing player. */
export function pendingDocs(
  local: Storage,
  record: AccountRecord,
  limit = 200,
): { key: string; value: string | null }[] {
  return Object.keys(record.changed)
    .slice(0, limit)
    .map((key) => ({ key, value: local.getItem(key) }));
}

/** A push landed: the server now has these values. Saves changed again since stay changed. */
export function pushed(
  record: AccountRecord,
  docs: readonly { readonly key: string; readonly value: string | null }[],
): AccountRecord {
  const synced = { ...record.synced };
  const changed = { ...record.changed };
  for (const { key, value } of docs) {
    const print = value === null ? GONE : fingerprint(value);
    if (value === null) delete synced[key];
    else synced[key] = print;
    if (changed[key]?.print === print) delete changed[key];
  }
  return { ...record, synced, changed };
}

/** A pull: the server's docs wait in the inbox for the next start; the revision moves on. */
export function stashPull(
  record: AccountRecord,
  docs: readonly SaveDoc[],
  rev: number,
): AccountRecord {
  const inbox = new Map(record.inbox.map((doc) => [doc.key, doc]));
  for (const doc of docs) {
    if (!isSyncedKey(doc.key) || !SAVE_KEY_PATTERN.test(doc.key)) continue;
    const updatedAt = Date.parse(doc.updatedAt);
    inbox.set(doc.key, {
      key: doc.key,
      value: doc.value,
      updatedAt: Number.isFinite(updatedAt) ? updatedAt : 0,
    });
  }
  return { ...record, rev: Math.max(record.rev, rev), inbox: [...inbox.values()] };
}

/**
 * Merges the inbox into the playing player's saves: the server's value wins unless the device
 * changed that save later and has not sent it yet. Then the inbox is empty.
 */
export function applyInbox(local: Storage, record: AccountRecord, now: number): AccountRecord {
  if (!record.inbox.length) return record;
  const scanned = scanChanges(local, record, now);
  const synced = { ...scanned.synced };
  const changed = { ...scanned.changed };
  for (const doc of record.inbox) {
    const localChange = changed[doc.key];
    if (localChange && localChange.at > doc.updatedAt) continue;
    try {
      if (doc.value === null) local.removeItem(doc.key);
      else local.setItem(doc.key, doc.value);
    } catch {
      // No room: keep what the device has, and send it as the newer value.
      continue;
    }
    if (doc.value === null) delete synced[doc.key];
    else synced[doc.key] = fingerprint(doc.value);
    delete changed[doc.key];
  }
  return { ...scanned, synced, changed, inbox: [] };
}

/** Adds a finished round, once: the same level started at the same time is the same round. */
export function queueEvent(record: AccountRecord, event: PlayEventBody): AccountRecord {
  const same = (other: PlayEventBody) =>
    other.game === event.game && other.level === event.level && other.startedAt === event.startedAt;
  if (record.events.some(same)) return record;
  return { ...record, events: [...record.events, event].slice(-MAX_QUEUED_EVENTS) };
}

export function withoutEvents(
  record: AccountRecord,
  sent: readonly PlayEventBody[],
): AccountRecord {
  const done = new Set(sent.map((event) => `${event.game}|${event.level}|${event.startedAt}`));
  return {
    ...record,
    events: record.events.filter(
      (event) => !done.has(`${event.game}|${event.level}|${event.startedAt}`),
    ),
  };
}

/**
 * Runs as the app starts, right after `bootPlayers`: mends a link an older tab dropped from the
 * registry, and merges the inbox of the player who plays now into their saves.
 */
export function bootAccounts(local: Storage | undefined, now: number) {
  if (!local) return;
  const registry = readRegistry(local);
  if (!registry) return;
  mendLinks(local, registry);
  const active = registry.active;
  if (!active || active === TRIAL) return;
  const record = readAccount(local, active);
  if (record?.inbox.length) writeAccount(local, applyInbox(local, record, now));
}

function mendLinks(local: Storage, registry: PlayerRegistry) {
  let mended = false;
  const players = registry.players.map((player) => {
    if (player.account || !readAccount(local, player.id)) return player;
    mended = true;
    return {
      ...player,
      account: {
        playerId: player.id,
        username: null,
        kind: 'child' as const,
        tokenKey: accountKey(player.id),
      },
    };
  });
  if (mended) writeRegistry(local, { ...registry, players });
}

export function readClassroom(local: Storage | undefined): ClassroomDevice | null {
  try {
    const stored: unknown = JSON.parse(local?.getItem(CLASSROOM_KEY) ?? 'null');
    if (!isRecord(stored) || typeof stored['token'] !== 'string' || !isRecord(stored['group']))
      return null;
    const group = stored['group'];
    if (typeof group['id'] !== 'string' || typeof group['name'] !== 'string') return null;
    const kids = (Array.isArray(stored['kids']) ? (stored['kids'] as unknown[]) : [])
      .filter(isRecord)
      .filter(
        (kid) =>
          typeof kid['id'] === 'string' &&
          typeof kid['name'] === 'string' &&
          typeof kid['username'] === 'string',
      )
      .map((kid) => ({
        id: kid['id'] as string,
        name: kid['name'] as string,
        username: kid['username'] as string,
        avatar: parseAvatar(kid['avatar']),
      }));
    return { token: stored['token'], group: { id: group['id'], name: group['name'] }, kids };
  } catch {
    return null;
  }
}

export function writeClassroom(local: Storage | undefined, device: ClassroomDevice | null) {
  try {
    if (device) local?.setItem(CLASSROOM_KEY, JSON.stringify(device));
    else local?.removeItem(CLASSROOM_KEY);
  } catch {
    /* The device simply stays as it was. */
  }
}
