import { ADMIN_ACCESS_PATH, type AdminAccess } from '../../app/core/analytics/usage-report';
import { createAuth, grownUp, type GrownUp } from '../accounts/auth';
import type { D1Database } from '../accounts/db';
import { ApiError, errorResponse } from '../accounts/http';

/**
 * Who may use `/api/admin/*`: a grown-up signed in through Better Auth whose user id is listed in
 * the `ADMIN_USER_IDS` Worker secret. Everyone else, signed in or not, gets the same `404` as any
 * unknown path.
 */

export { ADMIN_ACCESS_PATH };

export interface AdminEnv {
  readonly ACCOUNTS?: D1Database;
  readonly BETTER_AUTH_SECRET?: string;
  /** Comma-separated Better Auth user ids that may open the admin pages. */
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

export const adminJson = (body: unknown) =>
  new Response(JSON.stringify(body), { status: 200, headers: HEADERS });

export const hidden = () => errorResponse(new ApiError(404, 'not_found'));

export function adminIds(env: AdminEnv): string[] {
  return (env.ADMIN_USER_IDS ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
}

/** The signed-in admin, or null for anyone else. */
export async function adminUser(request: Request, env: AdminEnv): Promise<GrownUp | null> {
  const ids = adminIds(env);
  if (!env.ACCOUNTS || !env.BETTER_AUTH_SECRET || ids.length === 0) return null;
  const origin = new URL(request.url).origin;
  try {
    const user = await grownUp(
      createAuth({ ACCOUNTS: env.ACCOUNTS }, origin, env.BETTER_AUTH_SECRET),
      request,
    );
    return user && ids.includes(user.id) ? user : null;
  } catch {
    return null;
  }
}

/**
 * `GET /api/admin/access`: `{ admin }` for whoever asks, so the account page can offer the admin
 * pages to the owner (issue #608). It reveals nothing the public code does not; the admin
 * endpoints themselves still answer 404 to everyone else.
 */
export async function handleAdminAccess(request: Request, env: AdminEnv): Promise<Response> {
  if (request.method !== 'GET') return hidden();
  const body: AdminAccess = { admin: (await adminUser(request, env)) !== null };
  return adminJson(body);
}
