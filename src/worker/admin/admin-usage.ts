import {
  USAGE_PERIODS,
  USAGE_REPORT_PATH,
  type UsageAccounts,
} from '../../app/core/analytics/usage-report';
import { row, rows, type D1Database } from '../accounts/db';
import { ApiError, errorResponse } from '../accounts/http';
import { adminJson, adminUser, hidden, type AdminEnv } from './admin-access';
import { ANALYTICS_SQL_URL, buildUsageReport, wallClock, type UsageSql } from './usage-report';

/**
 * `GET /api/admin/usage?days=7|30|90`: the private usage dashboard's report (issue #591).
 *
 * Only the owner may read it (admin-access.ts); to everyone else it is an unknown path. The
 * Cloudflare token that reads Analytics Engine is the `CLOUDFLARE_ANALYTICS_TOKEN` secret and
 * never leaves the Worker.
 */

export const ADMIN_USAGE_PATH = USAGE_REPORT_PATH;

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
  const [users, signUps, kids, groups, synced, played] = await Promise.all([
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
    rows<{ player_id: string; hour: number }>(
      db,
      `SELECT DISTINCT player_id, started_at / 3600000 AS hour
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
  const playersByDay = dates.map(() => new Set<string>());
  for (const { player_id, hour } of played) {
    const day = index.get(wallClock(hour * 3_600_000).date);
    if (day !== undefined) playersByDay[day].add(player_id);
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
    playersDaily: playersByDay.map((players) => players.size),
    signUpsDaily,
  };
}

export async function handleAdminUsage(
  request: Request,
  env: AdminEnv,
  options: { readonly now?: number; readonly sql?: UsageSql } = {},
): Promise<Response> {
  if (request.method !== 'GET' || !(await adminUser(request, env))) return hidden();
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
    return adminJson(report);
  } catch (error) {
    return errorResponse(error instanceof ApiError ? error : new ApiError(502, 'stats_failed'));
  }
}
