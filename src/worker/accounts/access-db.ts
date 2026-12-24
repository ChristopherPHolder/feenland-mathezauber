import { row, rows, run, type D1Database } from './db';
import type { GroupRow, PlayerRow } from './rows';

/** Tokens, pairing codes and the login lockout. */

export type PlayerTokenKind = 'player' | 'device';

/** Writes `last_used_at` at most this often, to keep reads from turning into writes. */
const TOUCH_EVERY = 5 * 60_000;

export async function createPlayerToken(
  db: D1Database,
  token: { hash: string; playerId: string; kind: PlayerTokenKind; label: string },
  now: number,
) {
  await run(
    db,
    `INSERT INTO player_token (hash, id, player_id, kind, label, created_at, last_used_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    token.hash,
    crypto.randomUUID(),
    token.playerId,
    token.kind,
    token.label,
    now,
    now,
  );
}

/** The player a live token belongs to; bumps `last_used_at`. */
export async function playerForToken(db: D1Database, hash: string, now: number) {
  const found = await row<PlayerRow & { token_last_used_at: number | null }>(
    db,
    `SELECT p.*, t.last_used_at AS token_last_used_at FROM player_token t
     JOIN player p ON p.id = t.player_id WHERE t.hash = ? AND t.revoked_at IS NULL`,
    hash,
  );
  if (found && (found.token_last_used_at ?? 0) < now - TOUCH_EVERY) {
    await run(db, 'UPDATE player_token SET last_used_at = ? WHERE hash = ?', now, hash);
  }
  return found;
}

export async function revokePlayerToken(db: D1Database, hash: string, now: number) {
  await run(
    db,
    'UPDATE player_token SET revoked_at = ? WHERE hash = ? AND revoked_at IS NULL',
    now,
    hash,
  );
}

export interface TokenInfoRow {
  readonly id: string;
  readonly kind: PlayerTokenKind;
  readonly label: string;
  readonly created_at: number;
  readonly last_used_at: number | null;
}

export function liveTokensOf(db: D1Database, playerId: string) {
  return rows<TokenInfoRow>(
    db,
    `SELECT id, kind, label, created_at, last_used_at FROM player_token
     WHERE player_id = ? AND revoked_at IS NULL ORDER BY created_at`,
    playerId,
  );
}

export async function revokeTokenById(db: D1Database, playerId: string, id: string, now: number) {
  return (
    (await run(
      db,
      `UPDATE player_token SET revoked_at = ?
       WHERE id = ? AND player_id = ? AND revoked_at IS NULL`,
      now,
      id,
      playerId,
    )) > 0
  );
}

/** The group a live classroom-device token may read; bumps `last_used_at`. */
export async function groupForDevice(db: D1Database, hash: string, now: number) {
  const found = await row<GroupRow & { device_last_used_at: number | null }>(
    db,
    `SELECT g.*, d.last_used_at AS device_last_used_at FROM device_token d
     JOIN play_group g ON g.id = d.group_id WHERE d.hash = ? AND d.revoked_at IS NULL`,
    hash,
  );
  if (found && (found.device_last_used_at ?? 0) < now - TOUCH_EVERY) {
    await run(db, 'UPDATE device_token SET last_used_at = ? WHERE hash = ?', now, hash);
  }
  return found;
}

/** Stores a pairing code; false when the code is in use already (draw another). */
export async function createPairingCode(
  db: D1Database,
  pairing: { code: string; playerId: string; userId: string; expiresAt: number },
  now: number,
): Promise<boolean> {
  await run(db, 'DELETE FROM pairing_code WHERE expires_at <= ? OR used_at IS NOT NULL', now);
  const changed = await run(
    db,
    `INSERT INTO pairing_code (code, player_id, created_by, expires_at) VALUES (?, ?, ?, ?)
     ON CONFLICT DO NOTHING`,
    pairing.code,
    pairing.playerId,
    pairing.userId,
    pairing.expiresAt,
  );
  return changed > 0;
}

/**
 * Uses a pairing code once; returns its player id, or null when unknown, used or expired. The
 * grown-up who made it must still run a group the child is in, so a code never outlives their
 * access (their account deleted, or either of the two taken out of the group).
 */
export async function usePairingCode(db: D1Database, code: string, now: number) {
  const used = await row<{ player_id: string }>(
    db,
    `UPDATE pairing_code SET used_at = ? WHERE code = ? AND used_at IS NULL AND expires_at > ?
     AND EXISTS (SELECT 1 FROM group_member m JOIN group_owner o ON o.group_id = m.group_id
       WHERE m.player_id = pairing_code.player_id AND o.user_id = pairing_code.created_by)
     RETURNING player_id`,
    now,
    code,
    now,
  );
  return used?.player_id ?? null;
}

export const MAX_FAILURES = 5;
export const LOCK_MS = 15 * 60_000;

interface AttemptRow {
  readonly failures: number;
  readonly locked_until: number | null;
  readonly updated_at: number;
}

/** Seconds until `key` may try again, or 0. */
export async function lockedFor(db: D1Database, key: string, now: number): Promise<number> {
  const attempt = await row<AttemptRow>(db, 'SELECT * FROM login_attempt WHERE key = ?', key);
  if (!attempt?.locked_until || attempt.locked_until <= now) return 0;
  return Math.ceil((attempt.locked_until - now) / 1000);
}

/**
 * Counts a failed try. The count starts again after a lock ends or after a quiet lock-length
 * spell; the fifth failure in a row locks the key. Returns the lock's seconds, or 0.
 */
export async function recordFailure(db: D1Database, key: string, now: number): Promise<number> {
  const attempt = await row<AttemptRow>(
    db,
    `INSERT INTO login_attempt (key, failures, locked_until, updated_at) VALUES (?, 1, NULL, ?)
     ON CONFLICT (key) DO UPDATE SET
       failures = CASE
         WHEN (locked_until IS NOT NULL AND locked_until <= excluded.updated_at)
           OR updated_at <= excluded.updated_at - ? THEN 1
         ELSE failures + 1 END,
       locked_until = CASE WHEN locked_until > excluded.updated_at THEN locked_until ELSE NULL END,
       updated_at = excluded.updated_at
     RETURNING failures, locked_until, updated_at`,
    key,
    now,
    LOCK_MS,
  );
  if (!attempt || attempt.failures < MAX_FAILURES) return 0;
  const until = now + LOCK_MS;
  await run(db, 'UPDATE login_attempt SET locked_until = ? WHERE key = ?', until, key);
  return Math.ceil(LOCK_MS / 1000);
}

export async function clearFailures(db: D1Database, key: string) {
  await run(db, 'DELETE FROM login_attempt WHERE key = ?', key);
}
