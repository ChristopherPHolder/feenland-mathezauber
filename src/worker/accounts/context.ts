import { createAuth, grownUp, type Auth, type AuthEnv, type GrownUp } from './auth';
import { groupForDevice, playerForToken } from './access-db';
import type { D1Database } from './db';
import { ApiError } from './http';
import type { GroupRow, PlayerRow } from './rows';
import { bearer, sha256Hex } from './tokens';

export type AccountsEnv = AuthEnv;

/** What every accounts handler gets: the request, the database, the time and the route's ids. */
export interface Context {
  readonly request: Request;
  readonly url: URL;
  readonly db: D1Database;
  readonly env: AccountsEnv;
  /** Milliseconds since 1970; injected so specs can move time. */
  readonly now: number;
  /** The path's captured ids, in order. */
  readonly params: readonly string[];
}

export function param(context: Context, index: number): string {
  return context.params[index] ?? '';
}

/** Better Auth for this request's origin; 503 until the secret is set. */
export function authFor(context: Context): Auth {
  const secret = context.env.BETTER_AUTH_SECRET;
  if (!secret) throw new ApiError(503, 'accounts_unavailable');
  return createAuth(context.env, context.url.origin, secret);
}

export async function requireGrownUp(context: Context): Promise<GrownUp> {
  const user = await grownUp(authFor(context), context.request);
  if (!user) throw new ApiError(401, 'sign_in_required');
  return user;
}

export interface SignedInPlayer {
  readonly player: PlayerRow;
  readonly tokenHash: string;
}

export async function requirePlayer(context: Context): Promise<SignedInPlayer> {
  const token = bearer(context.request);
  if (!token) throw new ApiError(401, 'token_required');
  const tokenHash = await sha256Hex(token);
  const player = await playerForToken(context.db, tokenHash, context.now);
  if (!player) throw new ApiError(401, 'invalid_token');
  return { player, tokenHash };
}

export async function requireDevice(context: Context): Promise<GroupRow> {
  const token = bearer(context.request);
  if (!token) throw new ApiError(401, 'token_required');
  const group = await groupForDevice(context.db, await sha256Hex(token), context.now);
  if (!group) throw new ApiError(401, 'invalid_token');
  return group;
}
