import worker from '../../index';
import { handleAccounts } from '../router';
import { migratedD1 } from './sqlite-d1';

/** Not a real secret: only the specs sign cookies with it. */
export const TEST_SECRET = 'test-only-secret-0123456789abcdef0123456789abcdef';
export const ORIGIN = 'https://fun-math.example.dev';

export interface CallOptions {
  readonly body?: unknown;
  readonly cookie?: string;
  readonly token?: string;
  /** Defaults to the app's own origin; `null` sends none. */
  readonly origin?: string | null;
  readonly headers?: Record<string, string>;
}

/**
 * A fresh accounts database and helpers to call the API the way the app does: Better Auth
 * through the Worker's own `fetch`, the accounts API with a clock the spec can move.
 */
export function accountsHarness() {
  const db = migratedD1();
  const env = { ACCOUNTS: db, BETTER_AUTH_SECRET: TEST_SECRET };
  let now = Date.UTC(2026, 11, 7, 9, 0, 0);

  const request = (method: string, path: string, options: CallOptions = {}) => {
    const headers: Record<string, string> = { ...options.headers };
    if (options.origin !== null) headers['Origin'] = options.origin ?? ORIGIN;
    if (options.cookie) headers['Cookie'] = options.cookie;
    if (options.token) headers['Authorization'] = `Bearer ${options.token}`;
    if (options.body !== undefined) headers['Content-Type'] = 'application/json';
    return new Request(`${ORIGIN}${path}`, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  };

  const call = async (method: string, path: string, options: CallOptions = {}) => {
    const req = request(method, path, options);
    const response = path.startsWith('/api/auth/')
      ? await worker.fetch(req, env)
      : await handleAccounts(req, env, now);
    const text = await response.text();
    return {
      status: response.status,
      headers: response.headers,
      // oxlint-disable-next-line typescript/no-explicit-any -- specs read whatever came back
      body: (text ? JSON.parse(text) : null) as any,
    };
  };

  /** Signs a grown-up up and returns their session cookie. */
  const signUp = async (name: string, email: string, password = 'correct horse battery') => {
    const response = await worker.fetch(
      request('POST', '/api/auth/sign-up/email', { body: { name, email, password } }),
      env,
    );
    if (response.status !== 200) {
      throw new Error(`sign-up failed: ${response.status} ${await response.text()}`);
    }
    return cookieOf(response);
  };

  return {
    db,
    env,
    call,
    signUp,
    request,
    get now() {
      return now;
    },
    advance(ms: number) {
      now += ms;
    },
  };
}

/** The `name=value` pairs of a response's cookies, ready for a `Cookie` header. */
export function cookieOf(response: Response): string {
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(';')[0])
    .join('; ');
}
