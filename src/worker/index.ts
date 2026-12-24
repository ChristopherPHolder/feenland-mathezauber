import {
  UTM_FIELDS,
  MAX_BATCH_BYTES,
  parseUsageBatch,
  USAGE_ENDPOINT,
  type UsageBatch,
} from '../app/core/analytics/usage-events';
import { AUTH_BASE_PATH, createAuth } from './accounts/auth';
import { ADMIN_ACCESS_PATH, handleAdminAccess } from './admin/admin-access';
import { handleAdminPeople, isAdminPeoplePath } from './admin/admin-people';
import { ADMIN_USAGE_PATH, handleAdminUsage } from './admin/admin-usage';
import { VISITOR_ROW } from './admin/usage-report';
import type { D1Database } from './accounts/db';
import { ApiError, errorResponse } from './accounts/http';
import { handleAccounts } from './accounts/router';
import { firstToday } from './daily-visitors';

/**
 * The app's Worker. Static files never reach it: `run_worker_first` in wrangler.jsonc sends only
 * `/api/*` here, so everything else is served as before.
 *
 * `/api/auth/*` is Better Auth (grown-up sign-up, sign-in, sessions) and the rest of `/api/*` is
 * the accounts API in ./accounts (docs/architecture/accounts.md).
 *
 * `GET /api/admin/usage` is the owner's private usage dashboard (./admin, issue #591); to
 * everyone else it is an unknown path. So is `/api/admin/people`, where the owner looks after
 * accounts, families and classrooms (docs/architecture/admin.md). `GET /api/admin/access` tells
 * the account page whether to offer them (issue #608).
 *
 * `POST /api/events` stores the app's anonymous usage events in Workers Analytics Engine
 * (docs/analytics.md). It stores no IP address and no user agent: it adds only the country
 * Cloudflare already knows and the browser's family name, and counts each device once a day
 * (./daily-visitors).
 */

/** The part of Workers Analytics Engine this Worker uses. */
export interface AnalyticsDataset {
  writeDataPoint(point: {
    readonly indexes?: readonly string[];
    readonly blobs?: readonly (string | null)[];
    readonly doubles?: readonly number[];
  }): void;
}

export interface Env {
  readonly USAGE?: AnalyticsDataset;
  /** The accounts database (D1, EU jurisdiction). Optional so the events path runs without it. */
  readonly ACCOUNTS?: D1Database;
  /** Signs Better Auth's session cookies; set with `wrangler secret put BETTER_AUTH_SECRET`. */
  readonly BETTER_AUTH_SECRET?: string;
  /** Who may open the admin pages: comma-separated grown-up user ids (a Worker secret). */
  readonly ADMIN_USER_IDS?: string;
  /** Reads Analytics Engine for the usage dashboard (Account Analytics: Read; a Worker secret). */
  readonly CLOUDFLARE_ANALYTICS_TOKEN?: string;
}

type CloudflareRequest = Request & { readonly cf?: { readonly country?: unknown } };

/** Chrome, Safari, Firefox, Edge or other: enough to tell which engine an error came from. */
export function browserFamily(userAgent: string | null): string {
  const agent = userAgent ?? '';
  if (/Edg\//.test(agent)) return 'edge';
  if (/Firefox\/|FxiOS\//.test(agent)) return 'firefox';
  if (/Chrome\/|CriOS\//.test(agent)) return 'chrome';
  if (/Safari\//.test(agent)) return 'safari';
  return 'other';
}

/**
 * The hosts whose events count: the live site only. Local servers (`vp dev`, `vp preview`,
 * `wrangler dev`) and Cloudflare's preview URLs are test runs. A new domain for the app must be
 * added here, or its visits are dropped.
 */
export const USAGE_HOSTS: ReadonlySet<string> = new Set([
  'scoluna.com',
  'fun-math.chris-holder.workers.dev',
]);

/**
 * A request from a test run rather than a player: Headless Chrome (screenshot and check
 * scripts), an Electron app's built-in browser (the T3 Code and Claude previews agents check
 * with), or no browser at all (curl, Node). Every real browser's user agent starts `Mozilla/`.
 */
export function isTestRun(userAgent: string | null): boolean {
  const agent = userAgent ?? '';
  return !agent.startsWith('Mozilla/') || /HeadlessChrome\/|Electron\//.test(agent);
}

/**
 * One row per event. Blobs, in order: event, page, game, level, detail, visit, app version,
 * language, device, country, browser, hostname, then visit UTM fields in UTM_FIELDS order. Doubles: seconds, stars, count.
 */
export function dataPoints(batch: UsageBatch, country: string, browser: string, hostname: string) {
  return batch.events.map((event) => ({
    indexes: [event.name],
    blobs: [
      event.name,
      event.page ?? '',
      event.game ?? '',
      event.level ?? '',
      event.detail ?? '',
      batch.visit,
      batch.app,
      batch.locale,
      batch.device,
      country,
      browser,
      hostname,
      ...(event.name === 'visit' ? UTM_FIELDS.map((field) => event[field] ?? '') : []),
    ],
    doubles: [event.seconds ?? 0, event.stars ?? 0, event.count ?? 0],
  }));
}

/**
 * One more visitor today: a row of its own with nothing but the host, so it can't be joined to a
 * visit. Counting never gets in the way of the events themselves.
 */
async function countVisitor(request: Request, env: Env, hostname: string): Promise<void> {
  if (!env.ACCOUNTS || !env.USAGE) return;
  try {
    if (!(await firstToday(env.ACCOUNTS, request))) return;
    const blobs = Array.from({ length: 12 }, () => '');
    blobs[0] = VISITOR_ROW;
    blobs[11] = hostname;
    env.USAGE.writeDataPoint({ indexes: [VISITOR_ROW], blobs, doubles: [0, 0, 0] });
  } catch (error) {
    console.error('daily visitors', error instanceof Error ? error.name : 'unknown');
  }
}

export async function handleEvents(request: CloudflareRequest, env: Env): Promise<Response> {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  // Only the app itself posts here; another site's page cannot fill the dataset.
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return new Response(null, { status: 403 });
  const body = await request.text();
  if (body.length > MAX_BATCH_BYTES) return new Response(null, { status: 413 });
  let batch: UsageBatch | null;
  try {
    batch = parseUsageBatch(JSON.parse(body));
  } catch {
    batch = null;
  }
  if (!batch) return new Response(null, { status: 400 });
  // Test runs are not players: accept the batch and keep nothing (AGENTS.md, docs/analytics.md).
  const hostname = new URL(request.url).hostname;
  const testRun = !USAGE_HOSTS.has(hostname) || isTestRun(request.headers.get('User-Agent'));
  if (testRun) return new Response(null, { status: 204 });
  const country = typeof request.cf?.country === 'string' ? request.cf.country : '';
  const browser = browserFamily(request.headers.get('User-Agent'));
  for (const point of dataPoints(batch, country, browser, hostname))
    env.USAGE?.writeDataPoint(point);
  await countVisitor(request, env, hostname);
  return new Response(null, { status: 204 });
}

/** Better Auth at `/api/auth/*`, for this request's origin. */
export async function handleAuth(request: Request, env: Env): Promise<Response> {
  const secret = env.BETTER_AUTH_SECRET;
  if (!env.ACCOUNTS || !secret) return errorResponse(new ApiError(503, 'accounts_unavailable'));
  const auth = createAuth({ ACCOUNTS: env.ACCOUNTS }, new URL(request.url).origin, secret);
  return auth.handler(request);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === USAGE_ENDPOINT) return handleEvents(request, env);
    if (pathname === ADMIN_USAGE_PATH) return handleAdminUsage(request, env);
    if (pathname === ADMIN_ACCESS_PATH) return handleAdminAccess(request, env);
    if (isAdminPeoplePath(pathname)) return handleAdminPeople(request, env);
    if (pathname === AUTH_BASE_PATH || pathname.startsWith(`${AUTH_BASE_PATH}/`)) {
      return handleAuth(request, env);
    }
    if (pathname.startsWith('/api/') && env.ACCOUNTS) {
      return handleAccounts(request, { ...env, ACCOUNTS: env.ACCOUNTS });
    }
    return new Response('Not found', { status: 404 });
  },
};
