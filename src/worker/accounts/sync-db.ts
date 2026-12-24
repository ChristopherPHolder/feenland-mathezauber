import { row, rows, run, statement, type D1Database } from './db';
import { PICK_MS, PICKS_KEY, type PracticePick } from '../../app/core/accounts/practice-picks';
import type { PlayEvent, SaveWrite } from './validation';

/** Synced saves, play history and the overviews built from it. */

export interface SaveRow {
  readonly key: string;
  readonly value: string | null;
  readonly rev: number;
  readonly updated_at: number;
}

export function savesSince(db: D1Database, playerId: string, since: number) {
  return rows<SaveRow>(
    db,
    'SELECT key, value, rev, updated_at FROM save_doc WHERE player_id = ? AND rev > ? ORDER BY rev, key',
    playerId,
    since,
  );
}

export async function currentRev(db: D1Database, playerId: string) {
  return (
    (await row<{ save_rev: number }>(db, 'SELECT save_rev FROM player WHERE id = ?', playerId))
      ?.save_rev ?? 0
  );
}

/** How many of these keys the player does not have yet, and how many keys they have now. */
export async function keyCounts(db: D1Database, playerId: string, keys: readonly string[]) {
  const counts = await row<{ total: number; known: number }>(
    db,
    `SELECT COUNT(*) AS total,
       SUM(CASE WHEN key IN (SELECT value FROM json_each(?)) THEN 1 ELSE 0 END) AS known
     FROM save_doc WHERE player_id = ?`,
    JSON.stringify(keys),
    playerId,
  );
  return { total: counts?.total ?? 0, added: keys.length - (counts?.known ?? 0) };
}

/**
 * Writes a push in one transaction: the player's revision goes up by one and every written key
 * takes that revision, so `?since=` pulls see the whole push or none of it. Last write wins.
 */
export async function writeSaves(
  db: D1Database,
  playerId: string,
  docs: readonly SaveWrite[],
  now: number,
): Promise<number> {
  const [bumped] = await db.batch<{ save_rev: number }>([
    statement(
      db,
      'UPDATE player SET save_rev = save_rev + 1 WHERE id = ? RETURNING save_rev',
      playerId,
    ),
    ...docs.map(({ key, value }) =>
      statement(
        db,
        `INSERT INTO save_doc (player_id, key, value, rev, updated_at)
         VALUES (?, ?, ?, (SELECT save_rev FROM player WHERE id = ?), ?)
         ON CONFLICT (player_id, key) DO UPDATE SET
           value = excluded.value, rev = excluded.rev, updated_at = excluded.updated_at`,
        playerId,
        key,
        value,
        playerId,
        now,
      ),
    ),
  ]);
  const rev = bumped?.results[0]?.save_rev;
  if (rev === undefined) throw new Error('player missing while saving');
  return rev;
}

/** Stores finished rounds (a resent round is skipped) and bumps the player's last play. */
export async function addPlayEvents(
  db: D1Database,
  playerId: string,
  events: readonly PlayEvent[],
  now: number,
) {
  if (events.length === 0) return;
  const lastPlayed = Math.min(now, Math.max(...events.map((e) => e.startedAt + e.seconds * 1000)));
  await db.batch([
    ...events.map((e) =>
      statement(
        db,
        `INSERT INTO play_event (player_id, game, level, started_at, seconds, correct, mistakes, stars)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`,
        playerId,
        e.game,
        e.level,
        e.startedAt,
        e.seconds,
        e.correct,
        e.mistakes,
        e.stars,
      ),
    ),
    statement(
      db,
      'UPDATE player SET last_played_at = MAX(COALESCE(last_played_at, 0), ?) WHERE id = ?',
      lastPlayed,
      playerId,
    ),
  ]);
}

export interface PlayEventRow {
  readonly game: string;
  readonly level: string;
  readonly started_at: number;
  readonly seconds: number;
  readonly correct: number;
  readonly mistakes: number;
  readonly stars: number;
}

export function playEventsOf(db: D1Database, playerId: string) {
  return rows<PlayEventRow>(
    db,
    `SELECT game, level, started_at, seconds, correct, mistakes, stars FROM play_event
     WHERE player_id = ? ORDER BY started_at`,
    playerId,
  );
}

export interface LevelStatsRow {
  readonly player_id: string;
  readonly game: string;
  readonly level: string;
  readonly rounds: number;
  readonly seconds: number;
  readonly correct: number;
  readonly mistakes: number;
  readonly best_stars: number;
  readonly last_played_at: number;
}

/** Per child and level: rounds, time, answers and best stars between `from` and `to`. */
export function levelStats(db: D1Database, groupId: string, from: number, to: number) {
  return rows<LevelStatsRow>(
    db,
    `SELECT e.player_id, e.game, e.level, COUNT(*) AS rounds, SUM(e.seconds) AS seconds,
       SUM(e.correct) AS correct, SUM(e.mistakes) AS mistakes, MAX(e.stars) AS best_stars,
       MAX(e.started_at) AS last_played_at
     FROM play_event e
     JOIN group_member m ON m.player_id = e.player_id AND m.group_id = ?
     JOIN player p ON p.id = e.player_id AND p.kind = 'child'
     WHERE e.started_at >= ? AND e.started_at <= ?
     GROUP BY e.player_id, e.game, e.level
     ORDER BY last_played_at DESC`,
    groupId,
    from,
    to,
  );
}

/**
 * Each child's best stars per level, from their synced progress: what they reached before the
 * play history counted answers, or outside the asked days. The JSON text of `stars`, or null.
 */
export function savedStars(db: D1Database, groupId: string) {
  return rows<{ readonly player_id: string; readonly stars: string | null }>(
    db,
    `SELECT s.player_id, json_extract(s.value, '$.stars') AS stars
     FROM save_doc s
     JOIN group_member m ON m.player_id = s.player_id AND m.group_id = ?
     JOIN player p ON p.id = s.player_id AND p.kind = 'child'
     WHERE s.key = 'feenland.progress' AND json_valid(s.value)`,
    groupId,
  );
}

/** The picks a group's children have in their saves, whoever picked them. */
export function picksOf(db: D1Database, groupId: string) {
  return rows<{ readonly player_id: string; readonly value: string | null }>(
    db,
    `SELECT s.player_id, s.value FROM save_doc s
     JOIN group_member m ON m.player_id = s.player_id AND m.group_id = ?
     WHERE s.key = ?`,
    groupId,
    PICKS_KEY,
  );
}

/**
 * Writes one group's picks into several children's saves, in one transaction and two statements
 * however big the class is. What other groups picked is taken from the save at that moment, so a
 * parent and a teacher who save together never lose each other's picks. As with a push, each
 * child's revision goes up by one.
 */
export async function writePicks(
  db: D1Database,
  groupId: string,
  changes: readonly { readonly playerId: string; readonly picks: readonly PracticePick[] }[],
  now: number,
) {
  if (changes.length === 0) return;
  const docs = JSON.stringify(changes.map(({ playerId, picks }) => ({ id: playerId, picks })));
  await db.batch([
    statement(
      db,
      `UPDATE player SET save_rev = save_rev + 1
       WHERE id IN (SELECT json_extract(value, '$.id') FROM json_each(?))`,
      docs,
    ),
    statement(
      db,
      `INSERT INTO save_doc (player_id, key, value, rev, updated_at)
       SELECT p.id, ?, json_object('version', 1, 'picks', json((
         SELECT json_group_array(json(pick)) FROM (
           SELECT old.value AS pick FROM save_doc s
           JOIN json_each(CASE WHEN json_valid(s.value) THEN s.value ELSE '{}' END, '$.picks') old
           WHERE s.player_id = p.id AND s.key = ? AND CASE WHEN old.type = 'object'
             THEN json_extract(old.value, '$.by') <> ? AND json_extract(old.value, '$.at') > ?
             ELSE 0 END
           UNION ALL
           SELECT new.value FROM json_each(d.value, '$.picks') new
         )
       ))), p.save_rev, ?
       FROM json_each(?) d JOIN player p ON p.id = json_extract(d.value, '$.id')
       WHERE true
       ON CONFLICT (player_id, key) DO UPDATE SET
         value = excluded.value, rev = excluded.rev, updated_at = excluded.updated_at`,
      PICKS_KEY,
      PICKS_KEY,
      groupId,
      now - PICK_MS,
      now,
      docs,
    ),
  ]);
}

export async function deleteExpiredCodes(db: D1Database, now: number) {
  await run(db, 'DELETE FROM group_invite WHERE expires_at <= ? OR used_at IS NOT NULL', now);
}
