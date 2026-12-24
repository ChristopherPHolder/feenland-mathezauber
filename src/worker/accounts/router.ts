import type { GrownUp } from './auth';
import {
  requireDevice,
  requireGrownUp,
  requirePlayer,
  type AccountsEnv,
  type Context,
  type SignedInPlayer,
} from './context';
import type { GroupRow } from './rows';
import * as groups from './groups-handlers';
import { ApiError, checkSameOrigin, errorResponse, json } from './http';
import * as kids from './kids-handlers';
import * as me from './me-handlers';
import * as players from './player-handlers';
import * as practice from './practice-handlers';
import { toRosterKid } from './rows';
import { kidsOfGroups } from './groups-db';

/**
 * The accounts API's routes (docs/architecture/accounts.md). Each route names who may call it:
 * a signed-in grown-up (Better Auth session cookie), a player or a classroom device (bearer
 * token), or anyone (the player login).
 */
type Handler<Who> = (context: Context, who: Who) => Promise<Response>;

type Route =
  | { method: string; path: RegExp; guard: 'grown-up'; handle: Handler<GrownUp> }
  | { method: string; path: RegExp; guard: 'player'; handle: Handler<SignedInPlayer> }
  | { method: string; path: RegExp; guard: 'device'; handle: Handler<GroupRow> }
  | { method: string; path: RegExp; guard: 'public'; handle: Handler<null> };

const ID = '([A-Za-z0-9-]{1,64})';
const p = (pattern: string) => new RegExp(`^/api${pattern.replaceAll(':id', ID)}$`);

const grownUp = (method: string, path: string, handle: Handler<GrownUp>): Route => ({
  method,
  path: p(path),
  guard: 'grown-up',
  handle,
});
const player = (method: string, path: string, handle: Handler<SignedInPlayer>): Route => ({
  method,
  path: p(path),
  guard: 'player',
  handle,
});

async function roster(context: Context, group: GroupRow) {
  const kids = await kidsOfGroups(context.db, [group.id]);
  return json({ group: { id: group.id, name: group.name }, kids: kids.map(toRosterKid) });
}

export const ROUTES: readonly Route[] = [
  grownUp('GET', '/groups', groups.listGroups),
  grownUp('POST', '/groups', groups.addGroup),
  grownUp('GET', '/groups/:id', groups.getGroup),
  grownUp('PATCH', '/groups/:id', groups.updateGroup),
  grownUp('DELETE', '/groups/:id', groups.removeGroup),
  grownUp('POST', '/groups/:id/kids', groups.addKids),
  grownUp('POST', '/groups/:id/invites', groups.addInvite),
  grownUp('POST', '/groups/:id/device', groups.addDevice),
  grownUp('GET', '/groups/:id/overview', groups.overview),
  grownUp('GET', '/groups/:id/practice', practice.getPractice),
  grownUp('PUT', '/groups/:id/practice', practice.setPractice),
  grownUp('POST', '/invites/:id', groups.useInvite),
  grownUp('DELETE', '/devices/:id', groups.removeDevice),
  grownUp('PATCH', '/kids/:id', kids.updateKid),
  grownUp('DELETE', '/kids/:id', kids.removeKid),
  grownUp('POST', '/kids/:id/detach', kids.detachKid),
  grownUp('POST', '/kids/:id/pattern', kids.resetPattern),
  grownUp('GET', '/kids/:id/export', kids.exportKid),
  grownUp('POST', '/kids/:id/token', kids.kidToken),
  grownUp('GET', '/kids/:id/tokens', kids.listKidTokens),
  grownUp('DELETE', '/kids/:id/tokens/:id', kids.revokeKidToken),
  grownUp('POST', '/kids/:id/pairing', kids.kidPairing),
  grownUp('GET', '/me/player', me.getOwnPlayer),
  grownUp('POST', '/me/player/token', me.ownPlayerToken),
  grownUp('DELETE', '/account', me.removeAccount),
  { method: 'POST', path: p('/players/login'), guard: 'public', handle: players.login },
  player('POST', '/players/logout', players.logout),
  player('GET', '/players/me', players.me),
  player('PATCH', '/players/me', players.updateMe),
  player('GET', '/players/me/saves', players.pullSaves),
  player('PUT', '/players/me/saves', players.pushSaves),
  player('POST', '/players/me/events', players.pushEvents),
  { method: 'GET', path: p('/devices/roster'), guard: 'device', handle: roster },
];

/** Whether a path belongs to the accounts API (and not to Better Auth or the usage events). */
export function isAccountsPath(pathname: string): boolean {
  return ROUTES.some((route) => route.path.test(pathname));
}

async function dispatch(route: Route, context: Context): Promise<Response> {
  switch (route.guard) {
    case 'grown-up':
      return route.handle(context, await requireGrownUp(context));
    case 'player':
      return route.handle(context, await requirePlayer(context));
    case 'device':
      return route.handle(context, await requireDevice(context));
    case 'public':
      return route.handle(context, null);
  }
}

export async function handleAccounts(
  request: Request,
  env: AccountsEnv,
  now: number = Date.now(),
): Promise<Response> {
  const url = new URL(request.url);
  const matching = ROUTES.filter((route) => route.path.test(url.pathname));
  try {
    if (matching.length === 0) throw new ApiError(404, 'not_found');
    // `/devices/roster` also fits `/devices/:id`; the literal route wins for its method.
    const route = matching.find((r) => r.method === request.method);
    if (!route) throw new ApiError(405, 'method_not_allowed');
    if (request.method !== 'GET') checkSameOrigin(request);
    const params = route.path.exec(url.pathname)?.slice(1) ?? [];
    return await dispatch(route, { request, url, db: env.ACCOUNTS, env, now, params });
  } catch (error) {
    if (error instanceof ApiError) return errorResponse(error);
    console.error('accounts error', error);
    return errorResponse(new ApiError(500, 'server_error'));
  }
}
