import { betterAuth } from 'better-auth';
import type { D1Database } from './db';

/**
 * Grown-up accounts: Better Auth on the accounts database, mounted at `/api/auth/*` with cookie
 * sessions. Children are not Better Auth users; they sign in with tokens (tokens.ts).
 *
 * The app runs on a `*.workers.dev` host for now, so grown-ups sign in with email and password.
 * Passkeys (`@better-auth/passkey`) and email sign-in links (`magicLink`) join `plugins` once
 * the app has its own domain and an email sender; nothing else here has to change.
 */
export interface AuthEnv {
  readonly ACCOUNTS: D1Database;
  readonly BETTER_AUTH_SECRET?: string;
}

export const AUTH_BASE_PATH = '/api/auth';
export const MIN_PASSWORD_LENGTH = 8;

export function createAuth(env: AuthEnv, origin: string, secret: string) {
  return betterAuth({
    appName: 'Feenland Mathezauber',
    database: env.ACCOUNTS,
    secret,
    // The Worker serves the app and the API from one origin; it is whatever host asked.
    baseURL: origin,
    basePath: AUTH_BASE_PATH,
    trustedOrigins: [origin],
    emailAndPassword: {
      enabled: true,
      minPasswordLength: MIN_PASSWORD_LENGTH,
      maxPasswordLength: 128,
      // No email sender yet, so addresses are not verified.
      requireEmailVerification: false,
      autoSignIn: true,
    },
    // Workers keep no memory between requests, so the sign-in rate limits live in D1.
    rateLimit: { enabled: true, storage: 'database' },
    advanced: { ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] } },
    databaseHooks: {
      session: {
        create: {
          // Collect as little as possible: sessions keep no IP address or user agent.
          before: (session) =>
            Promise.resolve({ data: { ...session, ipAddress: null, userAgent: null } }),
        },
      },
    },
    plugins: [],
  });
}

export type Auth = ReturnType<typeof createAuth>;

/** The signed-in grown-up, or null. */
export interface GrownUp {
  readonly id: string;
  readonly name: string;
  readonly email: string;
}

export async function grownUp(auth: Auth, request: Request): Promise<GrownUp | null> {
  const found = await auth.api.getSession({ headers: request.headers });
  if (!found) return null;
  return { id: found.user.id, name: found.user.name, email: found.user.email };
}
