import { DOCUMENT } from '@angular/common';
import { inject, InjectionToken, Service } from '@angular/core';
import type { Avatar, Colour, Player, SaveDoc, StoredAvatar } from './accounts-api';
import type { Pattern } from './pattern-lock';

/** The `fetch` the accounts client calls; specs replace it. */
export const ACCOUNTS_FETCH = new InjectionToken<typeof fetch>('ACCOUNTS_FETCH', {
  factory: () => {
    const view = inject(DOCUMENT).defaultView;
    return (input, init) =>
      view?.fetch ? view.fetch(input, init) : Promise.reject(new TypeError('offline'));
  },
});

/** What a call came back with: the value, or the API's error code (`offline` without network). */
export type ApiResult<T> =
  | { readonly ok: true; readonly value: T }
  | {
      readonly ok: false;
      /** The HTTP status; 0 when the server could not be reached. */
      readonly status: number;
      readonly error: string;
      /** Seconds until a locked login may try again. */
      readonly retryAfter?: number;
    };

export interface LoginResponse {
  readonly token: string;
  readonly player: Player;
}

export interface SavesPull {
  readonly docs: readonly SaveDoc[];
  readonly rev: number;
}

export interface SavesPush {
  readonly rev: number;
  readonly docs: readonly { readonly key: string; readonly rev: number }[];
}

/** One round for the play history (`POST /api/players/me/events`). */
export interface PlayEventBody {
  readonly game: string;
  readonly level: string;
  /** Epoch milliseconds. */
  readonly startedAt: number;
  readonly seconds: number;
  readonly correct: number;
  readonly mistakes: number;
  readonly stars: number;
}

export interface Roster {
  readonly group: { readonly id: string; readonly name: string };
  readonly kids: readonly {
    readonly id: string;
    readonly name: string;
    readonly username: string;
    readonly avatar: StoredAvatar | null;
  }[];
}

export type LoginBody =
  | { readonly username: string; readonly pattern: Pattern }
  | { readonly code: string };

/**
 * The player side of the accounts API (docs/architecture/accounts.md): a child's login, their
 * saves and play history with their bearer token, and a classroom device's roster. Every call
 * resolves, never rejects: a lost connection comes back as `{ ok: false, status: 0 }`.
 */
@Service()
export class AccountsClient {
  private readonly fetch = inject(ACCOUNTS_FETCH);
  private readonly document = inject(DOCUMENT);

  login(body: LoginBody): Promise<ApiResult<LoginResponse>> {
    return this.call('POST', '/api/players/login', null, { ...body, label: this.deviceLabel() });
  }

  logout(token: string): Promise<ApiResult<null>> {
    return this.call('POST', '/api/players/logout', token, {});
  }

  me(token: string): Promise<ApiResult<Player>> {
    return this.call('GET', '/api/players/me', token);
  }

  updateMe(
    token: string,
    change: { readonly avatar?: Avatar | null; readonly colour?: Colour | null },
  ): Promise<ApiResult<Player>> {
    return this.call('PATCH', '/api/players/me', token, change);
  }

  /** A child changes their own pattern lock; the current one must be right (`403 wrong_pattern`). */
  changePattern(token: string, current: Pattern, next: Pattern): Promise<ApiResult<Player>> {
    return this.call('PATCH', '/api/players/me', token, { pattern: { current, next } });
  }

  pullSaves(token: string, since: number): Promise<ApiResult<SavesPull>> {
    return this.call('GET', `/api/players/me/saves${since > 0 ? `?since=${since}` : ''}`, token);
  }

  pushSaves(
    token: string,
    docs: readonly { readonly key: string; readonly value: string | null }[],
    keepalive = false,
  ): Promise<ApiResult<SavesPush>> {
    return this.call('PUT', '/api/players/me/saves', token, { docs }, keepalive);
  }

  postEvents(
    token: string,
    events: readonly PlayEventBody[],
    keepalive = false,
  ): Promise<ApiResult<null>> {
    return this.call('POST', '/api/players/me/events', token, { events }, keepalive);
  }

  roster(deviceToken: string): Promise<ApiResult<Roster>> {
    return this.call('GET', '/api/devices/roster', deviceToken);
  }

  private async call<T>(
    method: string,
    path: string,
    token: string | null,
    body?: unknown,
    keepalive = false,
  ): Promise<ApiResult<T>> {
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    let response: Response;
    try {
      const text = body === undefined ? undefined : JSON.stringify(body);
      response = await this.fetch(path, {
        method,
        headers,
        body: text,
        credentials: 'omit',
        cache: 'no-store',
        // A push as the page hides must outlive it; keepalive bodies are limited to 64 kB.
        keepalive: keepalive && (text?.length ?? 0) < 60_000,
      });
    } catch {
      return { ok: false, status: 0, error: 'offline' };
    }
    let data: unknown = null;
    try {
      data = response.status === 204 ? null : await response.json();
    } catch {
      data = null;
    }
    if (response.ok) return { ok: true, value: data as T };
    const error =
      data && typeof data === 'object' && typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : 'server_error';
    const retryAfter = (data as { retryAfter?: unknown } | null)?.retryAfter;
    return {
      ok: false,
      status: response.status,
      error,
      ...(typeof retryAfter === 'number' ? { retryAfter } : {}),
    };
  }

  /** A rough device name for the grown-ups' token list ("iPad"), never anything personal. */
  deviceLabel(): string {
    const navigator = this.document.defaultView?.navigator;
    const agent = navigator?.userAgent ?? '';
    // iPadOS Safari says "Macintosh"; only the touch screen gives it away.
    if (/iPad/.test(agent) || (/Macintosh/.test(agent) && (navigator?.maxTouchPoints ?? 0) > 1))
      return 'iPad';
    if (/iPhone/.test(agent)) return 'iPhone';
    if (/Android/.test(agent)) return 'Android';
    return 'Computer';
  }
}
