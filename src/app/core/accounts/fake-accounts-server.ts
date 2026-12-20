import type { Kid, Player, StoredAvatar } from './accounts-api';

type StoredKid = { -readonly [Field in keyof Kid]: Kid[Field] } & {
  pattern: number[];
};

/** The kid as the API shows it: the pattern lock never leaves the server. */
function kidView(kid: StoredKid): Kid {
  const view: Partial<StoredKid> = { ...kid };
  delete view.pattern;
  return view as Kid;
}

/**
 * A small accounts API in memory, for specs that follow a guest into an account and back out on
 * another device: groups and kids (with `id` and its `409 id_taken`), kid tokens, pattern logins,
 * and saves. Both the grown-up client (global `fetch`) and the player client (`ACCOUNTS_FETCH`)
 * can use `fetch`. Not part of the app build.
 */
export class FakeAccountsServer {
  readonly kids = new Map<string, StoredKid>();
  readonly groups = [
    { id: 'g1', kind: 'family' as const, name: 'Holder family', kidIds: [] as string[] },
  ];
  readonly saves = new Map<string, Map<string, string | null>>();
  readonly tokens = new Map<string, string>();
  readonly calls: string[] = [];
  /** `METHOD /path` of calls that fail as if the network dropped, once each. */
  readonly dropOnce = new Set<string>();
  private serial = 0;

  readonly fetch: typeof fetch = async (input, init) => {
    const path = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const method = init?.method ?? 'GET';
    const call = `${method} ${path.split('?')[0]}`;
    this.calls.push(call);
    if (this.dropOnce.delete(call)) throw new TypeError('Failed to fetch');
    const headers = (init?.headers ?? {}) as Record<string, string>;
    const bearer = headers['Authorization']?.replace(/^Bearer /, '') ?? null;
    const body =
      typeof init?.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : {};
    const [status, data] = this.answer(method, path, bearer, body);
    return new Response(status === 204 ? null : JSON.stringify(data), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  /** The saves the server keeps for a player, as key → stored text. */
  savesOf(id: string): Record<string, string> {
    return Object.fromEntries(
      [...(this.saves.get(id) ?? new Map<string, string | null>())].filter(
        (entry): entry is [string, string] => entry[1] !== null,
      ),
    );
  }

  private answer(
    method: string,
    path: string,
    bearer: string | null,
    body: Record<string, unknown>,
  ): [number, unknown] {
    const route = `${method} ${path.split('?')[0]}`;
    if (route === 'GET /api/auth/get-session')
      return [200, { session: {}, user: { id: 'u1', name: 'Anna', email: 'anna@example.com' } }];
    if (route === 'GET /api/groups')
      return [200, { groups: this.groups.map((group) => this.groupView(group)) }];
    if (route === 'POST /api/groups') {
      const group = {
        id: `g${this.groups.length + 1}`,
        kind: body['kind'] as 'family',
        name: String(body['name']),
        kidIds: [],
      };
      this.groups.push(group);
      return [201, this.groupView(group)];
    }
    const one = /^GET \/api\/groups\/([^/]+)$/.exec(route);
    if (one) {
      const group = this.groups.find((candidate) => candidate.id === one[1]);
      return group ? [200, this.groupView(group)] : [404, { error: 'not_found' }];
    }
    let match = /^POST \/api\/groups\/([^/]+)\/kids$/.exec(route);
    if (match) {
      const group = this.groups.find((candidate) => candidate.id === match![1]);
      if (!group) return [404, { error: 'not_found' }];
      const asked = body['kids'] as Partial<Kid>[];
      const clash = asked.find((kid) => kid.id && this.kids.has(kid.id));
      if (clash) return [409, { error: 'id_taken', id: clash.id }];
      const made = asked.map((kid) => this.makeKid(kid));
      group.kidIds.push(...made.map((kid) => kid.id));
      return [201, { kids: made }];
    }
    match = /^POST \/api\/kids\/([^/]+)\/(pattern|token)$/.exec(route);
    if (match) {
      const kid = this.kids.get(match[1]!);
      if (!kid) return [404, { error: 'not_found' }];
      if (match[2] === 'pattern') {
        kid.pattern = this.nextPattern();
        return [200, { pattern: kid.pattern }];
      }
      return [200, { token: this.issue(kid.id), player: this.player(kid) }];
    }
    if (route === 'POST /api/players/login') {
      const kid = [...this.kids.values()].find(
        (candidate) =>
          candidate.username === body['username'] &&
          candidate.pattern.join() === (body['pattern'] as number[]).join(),
      );
      if (!kid) return [401, { error: 'wrong_login' }];
      return [200, { token: this.issue(kid.id), player: this.player(kid) }];
    }
    const id = bearer ? this.tokens.get(bearer) : undefined;
    const kid = id ? this.kids.get(id) : undefined;
    if (
      route.startsWith('GET /api/players/me/saves') ||
      route.startsWith('PUT /api/players/me/saves')
    ) {
      if (!kid) return [401, { error: 'invalid_token' }];
      const store = this.saves.get(kid.id) ?? new Map<string, string | null>();
      this.saves.set(kid.id, store);
      if (method === 'PUT') {
        for (const doc of body['docs'] as { key: string; value: string | null }[])
          store.set(doc.key, doc.value);
        return [200, { rev: store.size, docs: [] }];
      }
      const docs = [...store].map(([key, value]) => ({
        key,
        value,
        rev: 1,
        updatedAt: '2026-12-12T09:00:00.000Z',
      }));
      return [200, { docs, rev: docs.length }];
    }
    if (route === 'PATCH /api/players/me') {
      if (!kid) return [401, { error: 'invalid_token' }];
      if (body['avatar']) kid.avatar = body['avatar'] as StoredAvatar;
      const change = body['pattern'] as { current: number[]; next: number[] } | undefined;
      if (change) {
        if (change.current.join() !== kid.pattern.join()) return [403, { error: 'wrong_pattern' }];
        kid.pattern = [...change.next];
      }
      return [200, this.player(kid)];
    }
    if (route === 'POST /api/players/me/events' || route === 'POST /api/players/logout')
      return [204, null];
    return [404, { error: 'not_found' }];
  }

  /** Makes a kid as the grown-up's app would see it right after `POST /api/groups/:id/kids`. */
  addKid(kid: Partial<Kid>): StoredKid {
    const made = this.makeKid(kid);
    this.groups[0]!.kidIds.push(made.id);
    return made;
  }

  private makeKid(kid: Partial<Kid>): StoredKid {
    this.serial += 1;
    const stored: StoredKid = {
      id: kid.id ?? `server-${this.serial}`,
      name: kid.name ?? 'Kid',
      username: `otter-${100 + this.serial}`,
      age: kid.age ?? null,
      gender: kid.gender ?? null,
      colour: kid.colour ?? null,
      readAloud: kid.readAloud ?? true,
      birthMonth: null,
      classYear: null,
      avatar: kid.avatar ?? null,
      createdAt: '2026-12-12T09:00:00.000Z',
      lastPlayedAt: null,
      pattern: this.nextPattern(),
    };
    this.kids.set(stored.id, stored);
    return stored;
  }

  /** A different valid pattern each time: a row, then down from its right end. */
  private nextPattern(): number[] {
    this.serial += 1;
    const row = (this.serial % 3) * 3;
    return [row, row + 1, row + 2, row === 6 ? 5 : row + 5];
  }

  private issue(id: string): string {
    const token = `tok-${id}-${this.tokens.size + 1}`;
    this.tokens.set(token, id);
    return token;
  }

  private player(kid: StoredKid): Player {
    return { ...kidView(kid), kind: 'child', groups: [] };
  }

  private groupView(group: (typeof this.groups)[number]) {
    return {
      id: group.id,
      kind: group.kind,
      name: group.name,
      role: 'owner',
      createdAt: '2026-12-01T09:00:00.000Z',
      kids: group.kidIds.map((id) => kidView(this.kids.get(id)!)),
      owners: [{ name: 'Anna', role: 'owner' }],
      devices: [],
    };
  }
}
