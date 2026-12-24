import {
  ADMIN_PEOPLE_PATH,
  MAX_PEOPLE_ROWS,
  PEOPLE_PAGE,
  type AdminDirectory,
  type AdminGroup,
  type AdminGrownUp,
  type AdminKid,
  type AdminKidRow,
  type AdminList,
} from '../../app/core/accounts/admin-people';
import type { D1Database } from '../accounts/db';
import { deleteAccount, deleteGroups } from '../accounts/groups-db';
import { ApiError, checkSameOrigin, errorResponse, noContent, notFound } from '../accounts/http';
import { iso, isoOrNull } from '../accounts/rows';
import { adminIds, adminJson, adminUser, hidden, type AdminEnv } from './admin-access';
import * as people from './people-db';

/**
 * `/api/admin/people`: where the owner looks after accounts (docs/architecture/admin.md): find a
 * grown-up, a child, a family or a classroom, take people out of a group or put them back, and
 * delete what should go. To everyone else every path here is unknown (admin-access.ts).
 */

interface Call {
  readonly db: D1Database;
  readonly url: URL;
  readonly now: number;
  readonly admins: readonly string[];
}

type Handler = (call: Call, id: string, other: string) => Promise<Response>;

const MAX_SEARCH = 100;

function listOf<Row extends { readonly total: number }, T>(
  found: readonly Row[],
  view: (row: Row) => T,
): AdminList<T> {
  return { total: found[0]?.total ?? 0, items: found.map(view) };
}

const kidView = (kid: people.KidRow): AdminKidRow => ({
  id: kid.id,
  name: kid.name,
  username: kid.username,
  createdAt: iso(kid.created_at),
  lastPlayedAt: isoOrNull(kid.last_played_at),
  groups: people.parseRefs(kid.groups),
});

const directory: Handler = async ({ db, url }) => {
  const asked = Math.floor(Number(url.searchParams.get('limit')));
  const search = {
    text: (url.searchParams.get('q') ?? '').trim().slice(0, MAX_SEARCH),
    limit: asked >= 1 ? Math.min(asked, MAX_PEOPLE_ROWS) : PEOPLE_PAGE,
  };
  const [groups, grownUps, kids, loose] = await Promise.all([
    people.findGroups(db, search),
    people.findGrownUps(db, search),
    people.findKids(db, search, { loose: false }),
    people.findKids(db, search, { loose: true }),
  ]);
  const body: AdminDirectory = {
    groups: listOf(groups, (group) => ({
      id: group.id,
      kind: group.kind,
      name: group.name,
      createdAt: iso(group.created_at),
      grownUps: JSON.parse(group.grown_ups) as string[],
      kids: group.kids,
    })),
    grownUps: listOf(grownUps, ({ id, name, email, createdAt, groups: refs }) => ({
      id,
      name,
      email,
      createdAt: new Date(createdAt).toISOString(),
      groups: people.parseRefs(refs),
    })),
    kids: listOf(kids, kidView),
    loose: listOf(loose, kidView),
  };
  return adminJson(body);
};

async function requireGroup(db: D1Database, id: string) {
  const group = await people.groupById(db, id);
  if (!group) throw notFound();
  return group;
}

const getGroup: Handler = async ({ db }, id) => {
  const group = await requireGroup(db, id);
  const [grownUps, kids] = await Promise.all([
    people.grownUpsOfGroup(db, id),
    people.kidsOfGroup(db, id),
  ]);
  const body: AdminGroup = {
    id: group.id,
    kind: group.kind,
    name: group.name,
    createdAt: iso(group.created_at),
    grownUps,
    kids: kids.map((kid) => ({
      id: kid.id,
      name: kid.name,
      username: kid.username,
      lastPlayedAt: isoOrNull(kid.last_played_at),
      onlyHere: kid.group_count === 1,
    })),
  };
  return adminJson(body);
};

const removeGroup: Handler = async ({ db }, id) => {
  await requireGroup(db, id);
  await deleteGroups(db, [id]);
  return noContent();
};

const addKid: Handler = async ({ db, now }, groupId, kidId) => {
  await requireGroup(db, groupId);
  if (!(await people.kidById(db, kidId))) throw notFound();
  await people.addKidToGroup(db, groupId, kidId, now);
  return noContent();
};

const takeKidOut: Handler = async ({ db }, groupId, kidId) => {
  if (!(await people.removeKidFromGroup(db, groupId, kidId))) throw notFound();
  return noContent();
};

const addGrownUp: Handler = async ({ db, now }, groupId, userId) => {
  await requireGroup(db, groupId);
  if (!(await people.grownUpById(db, userId))) throw notFound();
  await people.addGrownUpToGroup(db, groupId, userId, now);
  return noContent();
};

const takeGrownUpOut: Handler = async ({ db, now }, groupId, userId) => {
  const members = await people.grownUpsOfGroup(db, groupId);
  if (!members.some((member) => member.id === userId)) throw notFound();
  if (!(await people.removeGrownUpFromGroup(db, groupId, userId, now))) {
    throw new ApiError(409, 'last_grown_up');
  }
  return noContent();
};

const getGrownUp: Handler = async ({ db, admins }, id) => {
  const user = await people.grownUpById(db, id);
  if (!user) throw notFound();
  const groups = await people.groupsOfGrownUp(db, id);
  const body: AdminGrownUp = {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: new Date(user.createdAt).toISOString(),
    admin: admins.includes(user.id),
    groups: groups.map((group) => ({
      id: group.id,
      kind: group.kind,
      name: group.name,
      role: group.role,
      alone: group.grown_ups === 1,
    })),
  };
  return adminJson(body);
};

const removeGrownUp: Handler = async ({ db, admins }, id) => {
  // An admin deletes their own account on /account, never by a slip here.
  if (admins.includes(id)) throw new ApiError(409, 'admin_account');
  if (!(await people.grownUpById(db, id))) throw notFound();
  await deleteAccount(db, id);
  return noContent();
};

const getKid: Handler = async ({ db }, id) => {
  const kid = await people.kidById(db, id);
  if (!kid) throw notFound();
  const body: AdminKid = { ...kidView(kid), rounds: kid.rounds, devices: kid.devices };
  return adminJson(body);
};

const removeKid: Handler = async ({ db }, id) => {
  if (!(await people.deleteKid(db, id))) throw notFound();
  return noContent();
};

const route = (method: string, path: string, handle: Handler) => ({
  method,
  path: new RegExp(`^${ADMIN_PEOPLE_PATH}${path.replaceAll(':id', '([A-Za-z0-9_-]{1,64})')}$`),
  handle,
});

const ROUTES = [
  route('GET', '', directory),
  route('GET', '/groups/:id', getGroup),
  route('DELETE', '/groups/:id', removeGroup),
  route('PUT', '/groups/:id/kids/:id', addKid),
  route('DELETE', '/groups/:id/kids/:id', takeKidOut),
  route('PUT', '/groups/:id/grown-ups/:id', addGrownUp),
  route('DELETE', '/groups/:id/grown-ups/:id', takeGrownUpOut),
  route('GET', '/grown-ups/:id', getGrownUp),
  route('DELETE', '/grown-ups/:id', removeGrownUp),
  route('GET', '/kids/:id', getKid),
  route('DELETE', '/kids/:id', removeKid),
];

export function isAdminPeoplePath(pathname: string): boolean {
  return pathname === ADMIN_PEOPLE_PATH || pathname.startsWith(`${ADMIN_PEOPLE_PATH}/`);
}

export async function handleAdminPeople(
  request: Request,
  env: AdminEnv,
  now: number = Date.now(),
): Promise<Response> {
  const db = env.ACCOUNTS;
  if (!db || !(await adminUser(request, env))) return hidden();
  const url = new URL(request.url);
  try {
    if (request.method !== 'GET') checkSameOrigin(request);
    for (const { method, path, handle } of ROUTES) {
      const match = method === request.method ? path.exec(url.pathname) : null;
      if (match) {
        const call = { db, url, now, admins: adminIds(env) };
        return await handle(call, match[1] ?? '', match[2] ?? '');
      }
    }
    return hidden();
  } catch (error) {
    if (error instanceof ApiError) return errorResponse(error);
    // Only the kind of failure: an SQL error can quote names or emails.
    console.error('admin people', error instanceof Error ? error.name : 'unknown');
    return errorResponse(new ApiError(500, 'server_error'));
  }
}
