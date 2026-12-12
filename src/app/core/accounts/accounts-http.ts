/**
 * The one `fetch` the app's grown-up side makes to the Worker: same-origin with cookies, JSON in
 * and out, and every failure as an `AccountsError` with the server's error code
 * (docs/architecture/accounts.md, "Conventions").
 */

/** A request that failed: the HTTP status (0 when offline) and the server's error code. */
export class AccountsError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    /** Seconds until a locked login may try again (429). */
    readonly retryAfter: number | null = null,
  ) {
    super(`${status} ${code}`);
    this.name = 'AccountsError';
  }
}

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

/**
 * Calls `path` on the app's own origin. Requests that change something always send a JSON body
 * (an empty object if there is nothing to say), because the Worker refuses other content types.
 * A 204 resolves to `undefined`.
 */
export async function accountsFetch<T>(
  method: HttpMethod,
  path: string,
  body?: unknown,
): Promise<T> {
  const sendsBody = method !== 'GET' && method !== 'DELETE';
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: sendsBody
        ? { 'Content-Type': 'application/json', Accept: 'application/json' }
        : { Accept: 'application/json' },
      body: sendsBody ? JSON.stringify(body ?? {}) : undefined,
    });
  } catch {
    throw new AccountsError(0, 'offline');
  }
  if (response.status === 204) return undefined as T;
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new AccountsError(response.status, errorCode(data), retryAfter(data));
  return data as T;
}

/** The Worker says `{ error }`; Better Auth says `{ code, message }`. */
function errorCode(data: unknown): string {
  if (typeof data === 'object' && data !== null) {
    const { error, code } = data as Record<string, unknown>;
    if (typeof error === 'string') return error;
    if (typeof code === 'string') return code;
  }
  return 'server_error';
}

function retryAfter(data: unknown): number | null {
  if (typeof data !== 'object' || data === null) return null;
  const value = (data as Record<string, unknown>)['retryAfter'];
  return typeof value === 'number' ? value : null;
}
