import type { AdminGroupRef, AdminRole } from '../../app/core/accounts/admin-people';
import { row, rows, run, statement, type D1Database } from '../accounts/db';
import type { GroupRow } from '../accounts/rows';

/**
 * The people admin's SQL. Unlike `src/worker/accounts`, nothing here is limited to the groups a
 * grown-up runs, so only the admin routes may use it.
 */

/** Every list query binds these: the search in lower case, the same capitalised, the row limit. */
export interface Search {
  readonly text: string;
  readonly limit: number;
}

const bound = ({ text, limit }: Search) => {
  const lower = text.toLowerCase();
  return [lower, lower.charAt(0).toUpperCase() + lower.slice(1), limit] as const;
};

/** SQLite's lower() knows only A–Z, so "özlem" also looks for "Özlem". */
const has = (column: string) => `(instr(lower(${column}), ?1) > 0 OR instr(${column}, ?2) > 0)`;

const groupRefs = (from: string) => `(SELECT json_group_array(json_object(
    'id', r.id, 'kind', r.kind, 'name', r.name))
  FROM (SELECT g.id, g.kind, g.name FROM play_group g ${from} ORDER BY g.created_at) r)`;

export const parseRefs = (json: string) => JSON.parse(json) as AdminGroupRef[];

export function findGroups(db: D1Database, search: Search) {
  return rows<GroupRow & { grown_ups: string; kids: number; total: number }>(
    db,
    `SELECT g.*, count(*) OVER () AS total,
       (SELECT json_group_array(r.name) FROM (SELECT u.name FROM group_owner o
          JOIN "user" u ON u.id = o.user_id WHERE o.group_id = g.id
          ORDER BY o.role DESC, o.created_at) r) AS grown_ups,
       (SELECT count(*) FROM group_member m WHERE m.group_id = g.id) AS kids
     FROM play_group g
     WHERE ${has('g.name')} OR EXISTS (SELECT 1 FROM group_owner o
       JOIN "user" u ON u.id = o.user_id
       WHERE o.group_id = g.id AND (${has('u.name')} OR ${has('u.email')}))
     ORDER BY g.name COLLATE NOCASE, g.created_at, g.id LIMIT ?3`,
    ...bound(search),
  );
}

export interface GrownUpRow {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly createdAt: string;
}

export function findGrownUps(db: D1Database, search: Search) {
  return rows<GrownUpRow & { groups: string; total: number }>(
    db,
    `SELECT u.id, u.name, u.email, u."createdAt", count(*) OVER () AS total,
       ${groupRefs('JOIN group_owner o ON o.group_id = g.id WHERE o.user_id = u.id')} AS groups
     FROM "user" u WHERE ${has('u.name')} OR ${has('u.email')}
     ORDER BY u.name COLLATE NOCASE, u."createdAt", u.id LIMIT ?3`,
    ...bound(search),
  );
}

export interface KidRow {
  readonly id: string;
  readonly name: string;
  readonly username: string;
  readonly created_at: number;
  readonly last_played_at: number | null;
  readonly groups: string;
}

const KID = `p.id, p.name, p.username, p.created_at, p.last_played_at,
  ${groupRefs('JOIN group_member m ON m.group_id = g.id WHERE m.player_id = p.id')} AS groups`;

export function findKids(db: D1Database, search: Search, options: { loose: boolean }) {
  return rows<KidRow & { total: number }>(
    db,
    `SELECT ${KID}, count(*) OVER () AS total FROM player p
     WHERE p.kind = 'child' AND (${has('p.name')} OR ${has('p.username')})
       ${options.loose ? 'AND NOT EXISTS (SELECT 1 FROM group_member m WHERE m.player_id = p.id)' : ''}
     ORDER BY p.name COLLATE NOCASE, p.created_at, p.id LIMIT ?3`,
    ...bound(search),
  );
}

export function groupById(db: D1Database, id: string) {
  return row<GroupRow>(db, 'SELECT * FROM play_group WHERE id = ?', id);
}

export function grownUpsOfGroup(db: D1Database, groupId: string) {
  return rows<{ id: string; name: string; email: string; role: AdminRole }>(
    db,
    `SELECT u.id, u.name, u.email, o.role FROM group_owner o JOIN "user" u ON u.id = o.user_id
     WHERE o.group_id = ? ORDER BY o.role DESC, o.created_at, u.id`,
    groupId,
  );
}

export function kidsOfGroup(db: D1Database, groupId: string) {
  return rows<Omit<KidRow, 'groups' | 'created_at'> & { group_count: number }>(
    db,
    `SELECT p.id, p.name, p.username, p.last_played_at,
       (SELECT count(*) FROM group_member x WHERE x.player_id = p.id) AS group_count
     FROM player p JOIN group_member m ON m.player_id = p.id
     WHERE m.group_id = ? AND p.kind = 'child' ORDER BY p.name COLLATE NOCASE, p.created_at`,
    groupId,
  );
}

export function grownUpById(db: D1Database, id: string) {
  return row<GrownUpRow>(db, 'SELECT id, name, email, "createdAt" FROM "user" WHERE id = ?', id);
}

export function groupsOfGrownUp(db: D1Database, userId: string) {
  return rows<GroupRow & { role: AdminRole; grown_ups: number }>(
    db,
    `SELECT g.*, o.role,
       (SELECT count(*) FROM group_owner x WHERE x.group_id = g.id) AS grown_ups
     FROM play_group g JOIN group_owner o ON o.group_id = g.id
     WHERE o.user_id = ? ORDER BY g.created_at, g.id`,
    userId,
  );
}

export function kidById(db: D1Database, id: string) {
  return row<KidRow & { rounds: number; devices: number }>(
    db,
    `SELECT ${KID},
       (SELECT count(*) FROM play_event e WHERE e.player_id = p.id) AS rounds,
       (SELECT count(*) FROM player_token t
          WHERE t.player_id = p.id AND t.revoked_at IS NULL) AS devices
     FROM player p WHERE p.id = ? AND p.kind = 'child'`,
    id,
  );
}

export async function addKidToGroup(db: D1Database, groupId: string, kidId: string, now: number) {
  await run(
    db,
    `INSERT INTO group_member (group_id, player_id, created_at) VALUES (?, ?, ?)
     ON CONFLICT DO NOTHING`,
    groupId,
    kidId,
    now,
  );
}

/** Takes a child out of one group and keeps everything else, even when no group is left. */
export async function removeKidFromGroup(db: D1Database, groupId: string, kidId: string) {
  return (
    (await run(
      db,
      'DELETE FROM group_member WHERE group_id = ? AND player_id = ?',
      groupId,
      kidId,
    )) > 0
  );
}

export async function deleteKid(db: D1Database, id: string) {
  return (await run(db, "DELETE FROM player WHERE id = ? AND kind = 'child'", id)) > 0;
}

export async function addGrownUpToGroup(
  db: D1Database,
  groupId: string,
  userId: string,
  now: number,
) {
  await run(
    db,
    `INSERT INTO group_owner (group_id, user_id, role, created_at) VALUES (?, ?, 'co-owner', ?)
     ON CONFLICT DO NOTHING`,
    groupId,
    userId,
    now,
  );
}

/**
 * Takes a grown-up out of a group somebody else runs too; false when nobody else does. If they
 * owned it, the longest-standing co-owner becomes the owner. The ways back in go as well: the
 * group's open invites, and the classroom devices this grown-up set up.
 */
export async function removeGrownUpFromGroup(
  db: D1Database,
  groupId: string,
  userId: string,
  now: number,
) {
  // The database decides, so two removals at once can never leave a group with nobody.
  const removed = await run(
    db,
    `DELETE FROM group_owner WHERE group_id = ?1 AND user_id = ?2
     AND EXISTS (SELECT 1 FROM group_owner x WHERE x.group_id = ?1 AND x.user_id != ?2)`,
    groupId,
    userId,
  );
  if (removed === 0) return false;
  await db.batch([
    statement(
      db,
      `UPDATE group_owner SET role = 'owner' WHERE group_id = ?1
       AND user_id = (SELECT user_id FROM group_owner WHERE group_id = ?1
         ORDER BY created_at, user_id LIMIT 1)
       AND NOT EXISTS (SELECT 1 FROM group_owner WHERE group_id = ?1 AND role = 'owner')`,
      groupId,
    ),
    statement(db, 'DELETE FROM group_invite WHERE group_id = ? AND used_at IS NULL', groupId),
    statement(
      db,
      `UPDATE device_token SET revoked_at = ?
       WHERE group_id = ? AND created_by = ? AND revoked_at IS NULL`,
      now,
      groupId,
      userId,
    ),
  ]);
  return true;
}
