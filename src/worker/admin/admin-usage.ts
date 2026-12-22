import {
  ADMIN_ACCESS_PATH,
  type AdminAccess,
  USAGE_PERIODS,
  USAGE_REPORT_PATH,
  type UsageAccounts,
} from '../../app/core/analytics/usage-report';
import { createAuth, grownUp } from '../accounts/auth';
import { row, rows, type D1Database } from '../accounts/db';
import { ApiError, errorResponse } from '../accounts/http';
import { ANALYTICS_SQL_URL, buildUsageReport, wallClock, type UsageSql } from './usage-report';

/**
 * `GET /api/admin/usage?days=7|30|90`: the private usage dashboard's report (issue #591).
 *
 * Only the owner may read it: a grown-up signed in through Better Auth whose user id is listed
 * in the `ADMIN_USER_IDS` Worker secret. Everyone else, signed in or not, gets the same `404`
 * as any unknown path, so nobody learns the endpoint exists. The Cloudflare token that reads
 * Analytics Engine is the `CLOUDFLARE_ANALYTICS_TOKEN` secret and never leaves the Worker.
 */

export const ADMIN_USAGE_PATH = USAGE_REPORT_PATH;
export { ADMIN_ACCESS_PATH };

export interface AdminEnv {
  readonly ACCOUNTS?: D1Database;
  readonly BETTER_AUTH_SECRET?: string;
  /** Comma-separated Better Auth user ids that may open the dashboard. */
  readonly ADMIN_USER_IDS?: string;
  /** A Cloudflare API token with Account → Account Analytics → Read. */
  readonly CLOUDFLARE_ANALYTICS_TOKEN?: string;
}

const HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
};

const hidden = () => errorResponse(new ApiError(404, 'not_found'));

export function adminIds(env: AdminEnv): string[] {
  return (env.ADMIN_USER_IDS ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
}

/** Whether this request comes from a signed-in owner. */
export async function isAdmin(request: Request, env: AdminEnv): Promise<boolean> {
  const ids = adminIds(env);
  if (!env.ACCOUNTS || !env.BETTER_AUTH_SECRET || ids.length === 0) return false;
  const origin = new URL(request.url).origin;
  try {
    const user = await grownUp(
      createAuth({ ACCOUNTS: env.ACCOUNTS }, origin, env.BETTER_AUTH_SECRET),
      request,
    );
    return !!user && ids.includes(user.id);
  } catch {
    return false;
  }
}

/** Analytics Engine's SQL API with the Worker's token. */
export function analyticsSql(token: string, fetcher: typeof fetch = fetch): UsageSql {
  return async (query) => {
    const response = await fetcher(ANALYTICS_SQL_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: query,
    });
    if (!response.ok) throw new ApiError(502, 'stats_failed');
    const body = (await response.json()) as { data?: Record<string, unknown>[] };
    return body.data ?? [];
  };
}

/** Counts only: no names, emails or usernames leave the database. */
export async function accountCounts(
  db: D1Database,
  from: number,
  dates: readonly string[],
): Promise<UsageAccounts> {
  const fromIso = new Date(from).toISOString();
  const [users, signUps, kids, groups, synced] = await Promise.all([
    row<{ n: number }>(db, 'SELECT count(*) AS n FROM "user"'),
    rows<{ createdAt: string }>(
      db,
      'SELECT "createdAt" FROM "user" WHERE "createdAt" >= ?',
      fromIso,
    ),
    row<{ n: number; fresh: number | null }>(
      db,
      `SELECT count(*) AS n, sum(created_at >= ?) AS fresh FROM player WHERE kind = 'child'`,
      from,
    ),
    row<{ n: number; fresh: number | null }>(
      db,
      'SELECT count(*) AS n, sum(created_at >= ?) AS fresh FROM play_group',
      from,
    ),
    row<{ rounds: number; players: number }>(
      db,
      `SELECT count(*) AS rounds, count(DISTINCT player_id) AS players
         FROM play_event WHERE started_at >= ?`,
      from,
    ),
  ]);
  const index = new Map(dates.map((date, i) => [date, i]));
  const signUpsDaily = dates.map(() => 0);
  for (const { createdAt } of signUps) {
    const at = Date.parse(createdAt);
    const day = Number.isFinite(at) ? index.get(wallClock(at).date) : undefined;
    if (day !== undefined) signUpsDaily[day] += 1;
  }
  return {
    grownUps: users?.n ?? 0,
    newGrownUps: signUps.length,
    kids: kids?.n ?? 0,
    newKids: kids?.fresh ?? 0,
    groups: groups?.n ?? 0,
    newGroups: groups?.fresh ?? 0,
    syncedRounds: synced?.rounds ?? 0,
    syncedPlayers: synced?.players ?? 0,
    signUpsDaily,
  };
}

/**
 * `GET /api/admin/access`: `{ admin }` for whoever asks, so the account page can offer the
 * dashboard to the owner (issue #608). It reveals nothing the public code does not; the
 * dashboard itself still answers 404 to everyone else.
 */
export async function handleAdminAccess(request: Request, env: AdminEnv): Promise<Response> {
  if (request.method !== 'GET') return hidden();
  const body: AdminAccess = { admin: await isAdmin(request, env) };
  return new Response(JSON.stringify(body), { headers: HEADERS });
}

export async function handleAdminUsage(
  request: Request,
  env: AdminEnv,
  options: { readonly now?: number; readonly sql?: UsageSql } = {},
): Promise<Response> {
  if (request.method !== 'GET' || !(await isAdmin(request, env))) return hidden();
  const token = env.CLOUDFLARE_ANALYTICS_TOKEN;
  const sql = options.sql ?? (token ? analyticsSql(token) : null);
  if (!sql) return errorResponse(new ApiError(503, 'stats_unavailable'));
  const asked = Number(new URL(request.url).searchParams.get('days'));
  const days = USAGE_PERIODS.find((period) => period === asked) ?? 7;
  const db = env.ACCOUNTS;
  try {
    const report = await buildUsageReport({
      sql,
      days,
      now: options.now ?? Date.now(),
      accounts: db ? (from, dates) => accountCounts(db, from, dates) : undefined,
    });
    return new Response(JSON.stringify(report), { status: 200, headers: HEADERS });
  } catch (error) {
    return errorResponse(error instanceof ApiError ? error : new ApiError(502, 'stats_failed'));
  }
}
