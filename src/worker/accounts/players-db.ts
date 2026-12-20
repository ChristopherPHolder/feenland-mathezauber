import { row, rows, run, statement, type D1Database, type D1Value } from './db';
import { COLUMNS, type GroupRow, type PlayerRow } from './rows';
import type { KidFields } from './validation';

/** Players: children in groups and grown-ups' own profiles. */

export function playerById(db: D1Database, id: string) {
  return row<PlayerRow>(db, 'SELECT * FROM player WHERE id = ?', id);
}

export function childByUsername(db: D1Database, username: string) {
  return row<PlayerRow>(db, "SELECT * FROM player WHERE username = ? AND kind = 'child'", username);
}

export function adultPlayer(db: D1Database, userId: string) {
  return row<PlayerRow>(db, 'SELECT * FROM player WHERE owner_user_id = ?', userId);
}

export async function createAdultPlayer(
  db: D1Database,
  userId: string,
  name: string,
  now: number,
): Promise<PlayerRow> {
  // Two first calls at once must not make two profiles: the unique index decides.
  await run(
    db,
    `INSERT INTO player (id, kind, owner_user_id, name, created_at, updated_at)
     VALUES (?, 'adult', ?, ?, ?, ?) ON CONFLICT DO NOTHING`,
    crypto.randomUUID(),
    userId,
    [...name].slice(0, 30).join('') || 'Grown-up',
    now,
    now,
  );
  const created = await adultPlayer(db, userId);
  if (!created) throw new Error('adult player missing after insert');
  return created;
}

export function playerGroups(db: D1Database, playerId: string) {
  return rows<GroupRow>(
    db,
    `SELECT g.* FROM play_group g JOIN group_member m ON m.group_id = g.id
     WHERE m.player_id = ? ORDER BY g.created_at`,
    playerId,
  );
}

/** Whether the grown-up owns or co-owns a group the child is in. */
export async function canManageKid(db: D1Database, userId: string, kidId: string) {
  const found = await row(
    db,
    `SELECT 1 FROM group_member m JOIN group_owner o ON o.group_id = m.group_id
     JOIN player p ON p.id = m.player_id
     WHERE m.player_id = ? AND o.user_id = ? AND p.kind = 'child' LIMIT 1`,
    kidId,
    userId,
  );
  return found !== null;
}

/** Which of these ids or usernames are taken already. */
export async function takenIds(db: D1Database, ids: readonly string[]) {
  if (ids.length === 0) return new Set<string>();
  const found = await rows<{ id: string }>(
    db,
    'SELECT id FROM player WHERE id IN (SELECT value FROM json_each(?))',
    JSON.stringify(ids),
  );
  return new Set(found.map((r) => r.id));
}

export async function takenUsernames(db: D1Database, usernames: readonly string[]) {
  if (usernames.length === 0) return new Set<string>();
  const found = await rows<{ username: string }>(
    db,
    'SELECT username FROM player WHERE username IN (SELECT value FROM json_each(?))',
    JSON.stringify(usernames),
  );
  return new Set(found.map((r) => r.username));
}

function columnValue(key: keyof KidFields, value: KidFields[keyof KidFields]): D1Value {
  if (value === undefined || value === null) return null;
  if (key === 'readAloud') return value ? 1 : 0;
  if (key === 'avatar') return JSON.stringify(value);
  return value as string | number;
}

export interface NewChildRow {
  readonly id: string;
  readonly username: string;
  /** The pattern lock's hash (column `picture_hash`, named for the picture passwords before #603). */
  readonly patternHash: string;
  readonly fields: KidFields & { readonly name: string };
}

/** Adds children to a group, in one transaction. */
export async function insertChildren(
  db: D1Database,
  groupId: string,
  children: readonly NewChildRow[],
  now: number,
) {
  await db.batch(
    children.flatMap(({ id, username, patternHash, fields }) => [
      statement(
        db,
        `INSERT INTO player (id, kind, name, username, age, gender, colour, read_aloud,
           birth_month, class_year, avatar, picture_hash, created_at, updated_at)
         VALUES (?, 'child', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        fields.name,
        username,
        columnValue('age', fields.age),
        columnValue('gender', fields.gender),
        columnValue('colour', fields.colour),
        fields.readAloud === false ? 0 : 1,
        columnValue('birthMonth', fields.birthMonth),
        columnValue('classYear', fields.classYear),
        columnValue('avatar', fields.avatar),
        patternHash,
        now,
        now,
      ),
      statement(
        db,
        'INSERT INTO group_member (group_id, player_id, created_at) VALUES (?, ?, ?)',
        groupId,
        id,
        now,
      ),
    ]),
  );
}

/** Writes the given profile fields; returns false when nothing matched. */
export async function updatePlayer(
  db: D1Database,
  id: string,
  fields: KidFields,
  now: number,
): Promise<boolean> {
  const keys = (Object.keys(fields) as (keyof KidFields)[]).filter((k) => fields[k] !== undefined);
  const sets = keys.map((k) => `${COLUMNS[k]} = ?`);
  const values = keys.map((k) => columnValue(k, fields[k]));
  const changed = await run(
    db,
    `UPDATE player SET ${[...sets, 'updated_at = ?'].join(', ')} WHERE id = ?`,
    ...values,
    now,
    id,
  );
  return changed > 0;
}

export async function setPatternHash(db: D1Database, id: string, hash: string, now: number) {
  await run(db, 'UPDATE player SET picture_hash = ?, updated_at = ? WHERE id = ?', hash, now, id);
}

/**
 * Deletes the children among `ids` who are in no group any more, with all their data (tokens,
 * saves, play history follow through foreign keys).
 */
export function deleteOrphansStatement(db: D1Database, ids: readonly string[]) {
  return statement(
    db,
    `DELETE FROM player WHERE kind = 'child' AND id IN (SELECT value FROM json_each(?))
     AND NOT EXISTS (SELECT 1 FROM group_member m WHERE m.player_id = player.id)`,
    JSON.stringify(ids),
  );
}
