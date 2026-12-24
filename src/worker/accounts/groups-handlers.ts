import type { GrownUp } from './auth';
import { param, type Context } from './context';
import {
  acceptInvite,
  createDevice,
  createGroup,
  createInvite,
  deleteGroups,
  devicesOf,
  groupOfUser,
  groupsOfUser,
  kidsOfGroups,
  ownersOf,
  renameGroup,
  revokeDevice,
} from './groups-db';
import { ApiError, json, noContent, notFound, readObject } from './http';
import { createChildren } from './players';
import { iso, isoOrNull, toKid, type GroupRole, type GroupRow, type PlayerRow } from './rows';
import { deleteExpiredCodes, levelStats, savedStars } from './sync-db';
import { newId, newToken, randomCode, sha256Hex } from './tokens';
import {
  parseDays,
  parseGroupKind,
  parseGroupName,
  parseLabel,
  parseNewKids,
  parseSavedStars,
} from './validation';

/** Grown-up endpoints for families and classrooms. A group a grown-up does not run is a 404. */

const INVITE_MS = 7 * 24 * 3600_000;

function groupSummary(group: GroupRow & { role: GroupRole }, kids: readonly PlayerRow[]) {
  return {
    id: group.id,
    kind: group.kind,
    name: group.name,
    role: group.role,
    createdAt: iso(group.created_at),
    kids: kids.map(toKid),
  };
}

async function requireGroup(context: Context, user: GrownUp) {
  const group = await groupOfUser(context.db, param(context, 0), user.id);
  if (!group) throw notFound();
  return group;
}

export async function listGroups(context: Context, user: GrownUp) {
  const groups = await groupsOfUser(context.db, user.id);
  const kids = await kidsOfGroups(
    context.db,
    groups.map((g) => g.id),
  );
  return json({
    groups: groups.map((g) =>
      groupSummary(
        g,
        kids.filter((k) => k.group_id === g.id),
      ),
    ),
  });
}

export async function addGroup(context: Context, user: GrownUp) {
  const body = await readObject(context.request);
  const kind = parseGroupKind(body['kind']);
  const name = parseGroupName(body['name']);
  const group = await createGroup(context.db, user.id, { kind, name }, context.now);
  return json(groupSummary({ ...group, role: 'owner' }, []), 201);
}

export async function getGroup(context: Context, user: GrownUp) {
  const group = await requireGroup(context, user);
  const [kids, owners, devices] = await Promise.all([
    kidsOfGroups(context.db, [group.id]),
    ownersOf(context.db, group.id),
    devicesOf(context.db, group.id),
  ]);
  return json({
    ...groupSummary(group, kids),
    owners: owners.map(({ name, role }) => ({ name, role })),
    devices: devices.map((d) => ({
      id: d.id,
      label: d.label,
      createdAt: iso(d.created_at),
      lastUsedAt: isoOrNull(d.last_used_at),
    })),
  });
}

export async function updateGroup(context: Context, user: GrownUp) {
  const group = await requireGroup(context, user);
  const body = await readObject(context.request);
  const name = parseGroupName(body['name']);
  await renameGroup(context.db, group.id, name);
  return json(groupSummary({ ...group, name }, await kidsOfGroups(context.db, [group.id])));
}

export async function removeGroup(context: Context, user: GrownUp) {
  const group = await requireGroup(context, user);
  if (group.role !== 'owner') throw new ApiError(403, 'owner_only');
  await deleteGroups(context.db, [group.id]);
  return noContent();
}

export async function addKids(context: Context, user: GrownUp) {
  const group = await requireGroup(context, user);
  const kids = parseNewKids(await readObject(context.request));
  return json({ kids: await createChildren(context.db, group.id, kids, context.now) }, 201);
}

export async function addInvite(context: Context, user: GrownUp) {
  const group = await requireGroup(context, user);
  await deleteExpiredCodes(context.db, context.now);
  const code = randomCode(10);
  const expiresAt = context.now + INVITE_MS;
  await createInvite(context.db, group.id, user.id, code, expiresAt);
  return json({ code, expiresAt: iso(expiresAt) });
}

export async function useInvite(context: Context, user: GrownUp) {
  const code = param(context, 0);
  if (!/^[a-z0-9]{10}$/.test(code)) throw new ApiError(404, 'invite_not_found');
  const groupId = await acceptInvite(context.db, code, user.id, context.now);
  if (!groupId) throw new ApiError(404, 'invite_not_found');
  const group = await groupOfUser(context.db, groupId, user.id);
  if (!group) throw new ApiError(404, 'invite_not_found');
  return json(groupSummary(group, await kidsOfGroups(context.db, [group.id])));
}

export async function addDevice(context: Context, user: GrownUp) {
  const group = await requireGroup(context, user);
  const label = parseLabel(await readObject(context.request));
  const token = newToken();
  const id = newId();
  await createDevice(
    context.db,
    { id, hash: await sha256Hex(token), groupId: group.id, label, userId: user.id },
    context.now,
  );
  return json({ id, deviceToken: token, group: { id: group.id, name: group.name } });
}

export async function removeDevice(context: Context, user: GrownUp) {
  if (!(await revokeDevice(context.db, param(context, 0), user.id, context.now))) throw notFound();
  return noContent();
}

/**
 * Per child and level, what was played in the last `days` days. Grown-ups' play never shows.
 * `stars=1` adds each child's saved best stars, whenever they won them (the skill report).
 */
export async function overview(context: Context, user: GrownUp) {
  const group = await requireGroup(context, user);
  const days = parseDays(context.url.searchParams.get('days'));
  const to = context.now;
  const from = to - days * 24 * 3600_000;
  const withStars = context.url.searchParams.get('stars') === '1';
  const [kids, stats, saved] = await Promise.all([
    kidsOfGroups(context.db, [group.id]),
    levelStats(context.db, group.id, from, to),
    withStars ? savedStars(context.db, group.id) : [],
  ]);
  return json({
    from: iso(from),
    to: iso(to),
    days,
    kids: kids.map((kid) => {
      const levels = stats.filter((s) => s.player_id === kid.id);
      return {
        id: kid.id,
        name: kid.name,
        avatar: toKid(kid).avatar,
        seconds: levels.reduce((sum, l) => sum + l.seconds, 0),
        rounds: levels.reduce((sum, l) => sum + l.rounds, 0),
        stars: levels.reduce((sum, l) => sum + l.best_stars, 0),
        levels: levels.map((l) => ({
          game: l.game,
          level: l.level,
          rounds: l.rounds,
          seconds: l.seconds,
          correct: l.correct,
          mistakes: l.mistakes,
          bestStars: l.best_stars,
          lastPlayedAt: iso(l.last_played_at),
        })),
        ...(withStars
          ? { savedStars: parseSavedStars(saved.find((s) => s.player_id === kid.id)?.stars) }
          : {}),
      };
    }),
  });
}
