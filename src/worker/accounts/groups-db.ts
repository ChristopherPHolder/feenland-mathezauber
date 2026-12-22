import { row, rows, run, statement, type D1Database, type D1PreparedStatement } from './db';
import { deleteOrphansStatement } from './players-db';
import type { GroupRole, GroupRow, PlayerRow } from './rows';

/** Families and classrooms, their owners, invites and classroom devices. */

export function groupsOfUser(db: D1Database, userId: string) {
  return rows<GroupRow & { role: GroupRole }>(
    db,
    `SELECT g.*, o.role FROM play_group g JOIN group_owner o ON o.group_id = g.id
     WHERE o.user_id = ? ORDER BY g.created_at, g.id`,
    userId,
  );
}

export async function groupOfUser(db: D1Database, groupId: string, userId: string) {
  return row<GroupRow & { role: GroupRole }>(
    db,
    `SELECT g.*, o.role FROM play_group g JOIN group_owner o ON o.group_id = g.id
     WHERE g.id = ? AND o.user_id = ?`,
    groupId,
    userId,
  );
}

/** The children of these groups, each row tagged with its group. */
export function kidsOfGroups(db: D1Database, groupIds: readonly string[]) {
  if (groupIds.length === 0) return Promise.resolve([]);
  return rows<PlayerRow & { group_id: string }>(
    db,
    `SELECT p.*, m.group_id FROM player p JOIN group_member m ON m.player_id = p.id
     WHERE m.group_id IN (SELECT value FROM json_each(?)) AND p.kind = 'child'
     ORDER BY p.name COLLATE NOCASE, p.created_at`,
    JSON.stringify(groupIds),
  );
}

export function ownersOf(db: D1Database, groupId: string) {
  return rows<{ name: string; role: GroupRole }>(
    db,
    `SELECT u.name, o.role FROM group_owner o JOIN "user" u ON u.id = o.user_id
     WHERE o.group_id = ? ORDER BY o.role DESC, o.created_at`,
    groupId,
  );
}

export async function createGroup(
  db: D1Database,
  userId: string,
  group: Pick<GroupRow, 'kind' | 'name'>,
  now: number,
): Promise<GroupRow> {
  const id = crypto.randomUUID();
  await db.batch([
    statement(
      db,
      'INSERT INTO play_group (id, kind, name, created_at) VALUES (?, ?, ?, ?)',
      id,
      group.kind,
      group.name,
      now,
    ),
    statement(
      db,
      "INSERT INTO group_owner (group_id, user_id, role, created_at) VALUES (?, ?, 'owner', ?)",
      id,
      userId,
      now,
    ),
  ]);
  return { id, kind: group.kind, name: group.name, created_at: now };
}

export async function renameGroup(db: D1Database, groupId: string, name: string) {
  await run(db, 'UPDATE play_group SET name = ? WHERE id = ?', name, groupId);
}

/** Deletes groups, then the children who were only in them, with all their data. */
export async function deleteGroups(db: D1Database, groupIds: readonly string[]) {
  if (groupIds.length === 0) return;
  const members = await rows<{ player_id: string }>(
    db,
    'SELECT DISTINCT player_id FROM group_member WHERE group_id IN (SELECT value FROM json_each(?))',
    JSON.stringify(groupIds),
  );
  await db.batch([
    statement(
      db,
      'DELETE FROM play_group WHERE id IN (SELECT value FROM json_each(?))',
      JSON.stringify(groupIds),
    ),
    deleteOrphansStatement(
      db,
      members.map((m) => m.player_id),
    ),
  ]);
}

/** Takes a child out of every group this grown-up runs; deletes the child if no group is left. */
/**
 * Takes a kid out of this grown-up's groups and keeps everything else (issue #610): the profile,
 * saves and events stay even when the kid is left in no group, and the login card still works.
 */
export async function detachKidFromUserGroups(db: D1Database, userId: string, kidId: string) {
  await run(
    db,
    `DELETE FROM group_member WHERE player_id = ?
     AND group_id IN (SELECT group_id FROM group_owner WHERE user_id = ?)`,
    kidId,
    userId,
  );
}

export async function removeKidFromUserGroups(db: D1Database, userId: string, kidId: string) {
  await db.batch([
    statement(
      db,
      `DELETE FROM group_member WHERE player_id = ?
       AND group_id IN (SELECT group_id FROM group_owner WHERE user_id = ?)`,
      kidId,
      userId,
    ),
    deleteOrphansStatement(db, [kidId]),
  ]);
}

export async function createInvite(
  db: D1Database,
  groupId: string,
  userId: string,
  code: string,
  expiresAt: number,
) {
  await run(
    db,
    'INSERT INTO group_invite (code, group_id, created_by, expires_at) VALUES (?, ?, ?, ?)',
    code,
    groupId,
    userId,
    expiresAt,
  );
}

/** Uses an invite once; returns the group it was for, or null when it is unknown or spent. */
export async function acceptInvite(db: D1Database, code: string, userId: string, now: number) {
  const used = await row<{ group_id: string }>(
    db,
    `UPDATE group_invite SET used_at = ? WHERE code = ? AND used_at IS NULL AND expires_at > ?
     RETURNING group_id`,
    now,
    code,
    now,
  );
  if (!used) return null;
  await run(
    db,
    `INSERT INTO group_owner (group_id, user_id, role, created_at) VALUES (?, ?, 'co-owner', ?)
     ON CONFLICT DO NOTHING`,
    used.group_id,
    userId,
    now,
  );
  return used.group_id;
}

export interface DeviceRow {
  readonly id: string;
  readonly group_id: string;
  readonly label: string;
  readonly created_at: number;
  readonly last_used_at: number | null;
}

export function devicesOf(db: D1Database, groupId: string) {
  return rows<DeviceRow>(
    db,
    `SELECT id, group_id, label, created_at, last_used_at FROM device_token
     WHERE group_id = ? AND revoked_at IS NULL ORDER BY created_at`,
    groupId,
  );
}

export async function createDevice(
  db: D1Database,
  device: { id: string; hash: string; groupId: string; label: string; userId: string },
  now: number,
) {
  await run(
    db,
    `INSERT INTO device_token (id, hash, group_id, label, created_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    device.id,
    device.hash,
    device.groupId,
    device.label,
    device.userId,
    now,
  );
}

/** Revokes a classroom device of a group this grown-up runs; false when there is none. */
export async function revokeDevice(db: D1Database, deviceId: string, userId: string, now: number) {
  const changed = await run(
    db,
    `UPDATE device_token SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL
     AND group_id IN (SELECT group_id FROM group_owner WHERE user_id = ?)`,
    now,
    deviceId,
    userId,
  );
  return changed > 0;
}

/**
 * Deletes a grown-up's account. A group they own passes to its longest-standing co-owner, so a
 * second parent or co-teacher keeps it; a group with nobody else is deleted with the children
 * who are in no other group. Their own player, sessions and logins go with the user row.
 */
export async function deleteAccount(db: D1Database, userId: string) {
  const owned = await rows<{ group_id: string; heir: string | null }>(
    db,
    `SELECT o.group_id, (SELECT c.user_id FROM group_owner c
       WHERE c.group_id = o.group_id AND c.user_id != o.user_id
       ORDER BY c.created_at, c.user_id LIMIT 1) AS heir
     FROM group_owner o WHERE o.user_id = ? AND o.role = 'owner'`,
    userId,
  );
  const orphaned = owned.filter((g) => g.heir === null).map((g) => g.group_id);
  await deleteGroups(db, orphaned);
  const promotions: D1PreparedStatement[] = owned.flatMap(({ group_id, heir }) =>
    heir
      ? [
          statement(
            db,
            "UPDATE group_owner SET role = 'owner' WHERE group_id = ? AND user_id = ?",
            group_id,
            heir,
          ),
        ]
      : [],
  );
  await db.batch([
    ...promotions,
    statement(db, 'DELETE FROM player WHERE owner_user_id = ?', userId),
    statement(db, 'DELETE FROM "user" WHERE id = ?', userId),
  ]);
}
