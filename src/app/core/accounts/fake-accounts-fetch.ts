import { startingAvatar } from '@feenland/ui';
import type { Player } from './accounts-api';

/** One request the fake saw. */
export interface FakeCall {
  readonly method: string;
  readonly path: string;
  readonly token: string | null;
  readonly body: Record<string, unknown> | null;
  readonly keepalive: boolean;
}

export interface FakeReply {
  readonly status: number;
  readonly body?: unknown;
}

/**
 * A stand-in for the accounts API in specs: answers through `reply`, records every call and
 * can go offline. Not part of the app build.
 */
export class FakeAccountsFetch {
  readonly calls: FakeCall[] = [];
  offline = false;

  constructor(public reply: (call: FakeCall) => FakeReply = () => ({ status: 204 })) {}

  readonly fetch: typeof fetch = async (input, init) => {
    const headers = (init?.headers ?? {}) as Record<string, string>;
    const call: FakeCall = {
      method: init?.method ?? 'GET',
      path: typeof input === 'string' ? input : input instanceof URL ? input.href : input.url,
      token: headers['Authorization']?.replace(/^Bearer /, '') ?? null,
      body:
        typeof init?.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : null,
      keepalive: init?.keepalive === true,
    };
    this.calls.push(call);
    if (this.offline) throw new TypeError('Failed to fetch');
    const { status, body } = this.reply(call);
    return new Response(status === 204 ? null : JSON.stringify(body ?? {}), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  paths() {
    return this.calls.map((call) => `${call.method} ${call.path}`);
  }
}

export function serverPlayer(details: Partial<Player> = {}): Player {
  return {
    id: 'kid-1',
    name: 'Mia',
    username: 'otter-427',
    age: 7,
    gender: 'girl',
    colour: 'pink',
    readAloud: true,
    birthMonth: null,
    classYear: 2,
    avatar: { ...startingAvatar('girl', 'rider'), hat: 'crown' },
    createdAt: '2026-12-01T09:00:00.000Z',
    lastPlayedAt: null,
    kind: 'child',
    groups: [],
    ...details,
  };
}
