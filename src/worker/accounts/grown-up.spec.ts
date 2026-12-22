// @vitest-environment node
import { accountsHarness, ORIGIN } from './testing/harness';

const GUEST_ID = '0b6f4f3e-5d1a-4c1e-9e2b-6a7d8c9e0f12';

async function family() {
  const h = accountsHarness();
  const anna = await h.signUp('Anna', 'anna@example.com');
  const group = await h.call('POST', '/api/groups', {
    cookie: anna,
    body: { kind: 'family', name: 'The Hubers' },
  });
  const kids = await h.call('POST', `/api/groups/${group.body.id}/kids`, {
    cookie: anna,
    body: { kids: [{ name: 'Mia', age: 7, gender: 'girl' }, { name: 'Leo' }] },
  });
  return { h, anna, groupId: group.body.id as string, kids: kids.body.kids };
}

describe('Grown-up accounts', () => {
  it('signs grown-ups up with email and password, keeping no IP address or user agent', async () => {
    const h = accountsHarness();
    const short = await h.call('POST', '/api/auth/sign-up/email', {
      body: { name: 'Bo', email: 'bo@example.com', password: 'short' },
    });
    expect(short.status).toBe(400);
    const cookie = await h.signUp('Bo', 'bo@example.com');
    expect(cookie).toContain('better-auth.session_token=');
    const session = await h.call('GET', '/api/auth/get-session', { cookie });
    expect(session.body.user.email).toBe('bo@example.com');
    const stored = h.db.sqlite.prepare('SELECT "ipAddress", "userAgent" FROM session').all();
    expect(stored).toEqual([{ ipAddress: null, userAgent: null }]);
  });

  it('asks for a session on every grown-up endpoint', async () => {
    const h = accountsHarness();
    const paths: [string, string][] = [
      ['GET', '/api/groups'],
      ['POST', '/api/groups'],
      ['GET', '/api/groups/x'],
      ['PATCH', '/api/kids/x'],
      ['GET', '/api/me/player'],
      ['DELETE', '/api/account'],
      ['GET', '/api/groups/x/overview'],
    ];
    for (const [method, path] of paths) {
      const response = await h.call(method, path, { body: method === 'GET' ? undefined : {} });
      expect([method, path, response.status, response.body]).toEqual([
        method,
        path,
        401,
        { error: 'sign_in_required' },
      ]);
    }
  });

  it('refuses other origins and non-JSON bodies, and allows no other origin to read', async () => {
    const { h, anna } = await family();
    const crossSite = await h.call('POST', '/api/groups', {
      cookie: anna,
      origin: 'https://evil.example',
      body: { kind: 'family', name: 'Evil' },
    });
    expect(crossSite.status).toBe(403);
    const form = await h.call('POST', '/api/groups', {
      cookie: anna,
      headers: { 'Content-Type': 'text/plain' },
    });
    expect(form.status).toBe(415);
    const list = await h.call('GET', '/api/groups', { cookie: anna });
    expect(list.headers.get('Access-Control-Allow-Origin')).toBeNull();
    expect(list.headers.get('Cache-Control')).toBe('no-store');
  });

  it('creates a family with kids who get usernames and a pattern lock shown once', async () => {
    const { h, anna, groupId, kids } = await family();
    expect(kids).toHaveLength(2);
    expect(kids[0]).toMatchObject({ name: 'Mia', age: 7, gender: 'girl', readAloud: true });
    expect(kids[0].username).toMatch(/^[a-z]+-\d{3}$/);
    expect(new Set(kids[0].pattern).size).toBe(4);
    const group = await h.call('GET', `/api/groups/${groupId}`, { cookie: anna });
    expect(group.body).toMatchObject({ kind: 'family', name: 'The Hubers', role: 'owner' });
    expect(group.body.owners).toEqual([{ name: 'Anna', role: 'owner' }]);
    expect(group.body.kids.map((k: { name: string }) => k.name)).toEqual(['Leo', 'Mia']);
    expect(group.body.kids[0].pattern).toBeUndefined();
    expect(JSON.stringify(group.body)).not.toContain('anna@example.com');
    const list = await h.call('GET', '/api/groups', { cookie: anna });
    expect(list.body.groups).toHaveLength(1);
    expect(list.body.groups[0].kids).toHaveLength(2);
  });

  it('upgrades a guest with its background id, and refuses an id that is taken', async () => {
    const { h, anna, groupId } = await family();
    const added = await h.call('POST', `/api/groups/${groupId}/kids`, {
      cookie: anna,
      body: { kids: [{ id: GUEST_ID, name: 'Guest' }] },
    });
    expect(added.status).toBe(201);
    expect(added.body.kids[0].id).toBe(GUEST_ID);
    const again = await h.call('POST', `/api/groups/${groupId}/kids`, {
      cookie: anna,
      body: { kids: [{ name: 'Other' }, { id: GUEST_ID, name: 'Guest' }] },
    });
    expect(again.status).toBe(409);
    expect(again.body).toEqual({ error: 'id_taken', id: GUEST_ID });
    const group = await h.call('GET', `/api/groups/${groupId}`, { cookie: anna });
    expect(group.body.kids).toHaveLength(3);
  });

  it('never lets a grown-up reach another family or its kids', async () => {
    const { h, groupId, kids } = await family();
    const ben = await h.signUp('Ben', 'ben@example.com');
    const kidId = kids[0].id;
    const attempts: [string, string, unknown?][] = [
      ['GET', `/api/groups/${groupId}`],
      ['PATCH', `/api/groups/${groupId}`, { name: 'Mine' }],
      ['DELETE', `/api/groups/${groupId}`],
      ['POST', `/api/groups/${groupId}/kids`, { kids: [{ name: 'Spy' }] }],
      ['POST', `/api/groups/${groupId}/invites`, {}],
      ['POST', `/api/groups/${groupId}/device`, {}],
      ['GET', `/api/groups/${groupId}/overview`],
      ['PATCH', `/api/kids/${kidId}`, { name: 'Changed' }],
      ['DELETE', `/api/kids/${kidId}`],
      ['POST', `/api/kids/${kidId}/detach`, {}],
      ['POST', `/api/kids/${kidId}/pattern`, {}],
      ['GET', `/api/kids/${kidId}/export`],
      ['POST', `/api/kids/${kidId}/token`, {}],
      ['GET', `/api/kids/${kidId}/tokens`],
      ['POST', `/api/kids/${kidId}/pairing`, {}],
    ];
    for (const [method, path, body] of attempts) {
      const response = await h.call(method, path, { cookie: ben, body });
      expect([method, path, response.status]).toEqual([method, path, 404]);
    }
    const bens = await h.call('GET', '/api/groups', { cookie: ben });
    expect(bens.body.groups).toEqual([]);
    const mia = h.db.sqlite.prepare('SELECT name FROM player WHERE id = ?').get(kidId);
    expect(mia).toEqual({ name: 'Mia' });
  });

  it('lets a grown-up edit what they own, with free usernames only', async () => {
    const { h, anna, kids } = await family();
    const [mia, leo] = kids;
    const edited = await h.call('PATCH', `/api/kids/${mia.id}`, {
      cookie: anna,
      body: {
        name: 'Mia R',
        username: 'unicorn-77',
        classYear: 2,
        birthMonth: 5,
        readAloud: false,
      },
    });
    expect(edited.status).toBe(200);
    expect(edited.body).toMatchObject({
      name: 'Mia R',
      username: 'unicorn-77',
      classYear: 2,
      birthMonth: 5,
      readAloud: false,
    });
    const taken = await h.call('PATCH', `/api/kids/${leo.id}`, {
      cookie: anna,
      body: { username: 'unicorn-77' },
    });
    expect(taken).toMatchObject({ status: 409, body: { error: 'username_taken' } });
    const invalid = await h.call('PATCH', `/api/kids/${leo.id}`, {
      cookie: anna,
      body: { username: 'Unicorn 77' },
    });
    expect(invalid).toMatchObject({ status: 400, body: { error: 'invalid_username' } });
  });

  it('shares a group with a co-owner by invite, and only the owner deletes it', async () => {
    const { h, anna, groupId, kids } = await family();
    const invite = await h.call('POST', `/api/groups/${groupId}/invites`, {
      cookie: anna,
      body: {},
    });
    expect(invite.body.code).toMatch(/^[a-z0-9]{10}$/);
    const ben = await h.signUp('Ben', 'ben@example.com');
    const joined = await h.call('POST', `/api/invites/${invite.body.code}`, { cookie: ben });
    expect(joined.body).toMatchObject({ id: groupId, role: 'co-owner' });
    const reused = await h.call('POST', `/api/invites/${invite.body.code}`, {
      cookie: await h.signUp('Cy', 'cy@example.com'),
    });
    expect(reused.status).toBe(404);
    const edit = await h.call('PATCH', `/api/kids/${kids[0].id}`, {
      cookie: ben,
      body: { age: 8 },
    });
    expect(edit.body.age).toBe(8);
    const owners = await h.call('GET', `/api/groups/${groupId}`, { cookie: ben });
    expect(owners.body.owners).toEqual([
      { name: 'Anna', role: 'owner' },
      { name: 'Ben', role: 'co-owner' },
    ]);
    const benDeletes = await h.call('DELETE', `/api/groups/${groupId}`, { cookie: ben });
    expect(benDeletes).toMatchObject({ status: 403, body: { error: 'owner_only' } });
  });

  it('expires invites after 7 days', async () => {
    const { h, anna, groupId } = await family();
    const invite = await h.call('POST', `/api/groups/${groupId}/invites`, {
      cookie: anna,
      body: {},
    });
    h.advance(7 * 24 * 3600_000 + 1);
    const ben = await h.signUp('Ben', 'ben@example.com');
    const late = await h.call('POST', `/api/invites/${invite.body.code}`, { cookie: ben });
    expect(late).toMatchObject({ status: 404, body: { error: 'invite_not_found' } });
  });

  it('deletes a group with the kids who are in no other group, and all their data', async () => {
    const { h, anna, groupId, kids } = await family();
    const [mia, leo] = kids;
    const school = await h.call('POST', '/api/groups', {
      cookie: anna,
      body: { kind: 'classroom', name: '2b' },
    });
    h.db.sqlite
      .prepare('INSERT INTO group_member (group_id, player_id, created_at) VALUES (?, ?, 0)')
      .run(school.body.id, leo.id);
    const token = await h.call('POST', `/api/kids/${mia.id}/token`, { cookie: anna, body: {} });
    await h.call('PUT', '/api/players/me/saves', {
      token: token.body.token,
      body: { docs: [{ key: 'feenland.bakery.v1', value: '{}' }] },
    });
    const deleted = await h.call('DELETE', `/api/groups/${groupId}`, { cookie: anna });
    expect(deleted.status).toBe(204);
    const players = h.db.sqlite.prepare('SELECT name FROM player ORDER BY name').all();
    expect(players).toEqual([{ name: 'Leo' }]);
    expect(h.db.sqlite.prepare('SELECT COUNT(*) AS n FROM save_doc').get()).toEqual({ n: 0 });
    expect(h.db.sqlite.prepare('SELECT COUNT(*) AS n FROM player_token').get()).toEqual({ n: 0 });
    const gone = await h.call('GET', '/api/players/me', { token: token.body.token });
    expect(gone.status).toBe(401);
  });

  it('removes a kid from the grown-up’s groups and deletes them when no group is left', async () => {
    const { h, anna, kids } = await family();
    const removed = await h.call('DELETE', `/api/kids/${kids[0].id}`, { cookie: anna });
    expect(removed.status).toBe(204);
    expect(h.db.sqlite.prepare('SELECT id FROM player WHERE id = ?').get(kids[0].id)).toBe(
      undefined,
    );
  });

  it('detaches a kid from the grown-up’s groups and keeps the profile and progress', async () => {
    const { h, anna, groupId, kids } = await family();
    const kidId = kids[0].id;
    const { token } = (await h.call('POST', `/api/kids/${kidId}/token`, { cookie: anna, body: {} }))
      .body;
    await h.call('PUT', '/api/players/me/saves', {
      token,
      body: { docs: [{ key: 'feenland.room', value: '{"bed":1}' }] },
    });

    const detached = await h.call('POST', `/api/kids/${kidId}/detach`, { cookie: anna, body: {} });
    expect(detached.status).toBe(204);
    // Out of Anna's family, and out of her reach…
    const group = await h.call('GET', `/api/groups/${groupId}`, { cookie: anna });
    expect(group.body.kids.map((kid: { id: string }) => kid.id)).not.toContain(kidId);
    const reach = await h.call('PATCH', `/api/kids/${kidId}`, {
      cookie: anna,
      body: { name: 'X' },
    });
    expect(reach.status).toBe(404);
    // …but never deleted, even in no group: the profile, saves and sign-in stay.
    expect(h.db.sqlite.prepare('SELECT id FROM player WHERE id = ?').get(kidId)).toEqual({
      id: kidId,
    });
    expect(
      h.db.sqlite.prepare('SELECT COUNT(*) AS n FROM save_doc WHERE player_id = ?').get(kidId),
    ).toEqual({ n: 1 });
    expect((await h.call('GET', '/api/players/me', { token })).status).toBe(200);
  });

  it('exports a kid with saves and play history', async () => {
    const { h, anna, kids } = await family();
    const { token } = (
      await h.call('POST', `/api/kids/${kids[0].id}/token`, { cookie: anna, body: {} })
    ).body;
    await h.call('PUT', '/api/players/me/saves', {
      token,
      body: { docs: [{ key: 'feenland.room', value: '{"bed":1}' }] },
    });
    await h.call('POST', '/api/players/me/events', {
      token,
      body: {
        events: [
          {
            game: 'bakery',
            level: 'bakery-1',
            startedAt: h.now - 60_000,
            seconds: 50,
            correct: 8,
            mistakes: 2,
            stars: 2,
          },
        ],
      },
    });
    const exported = await h.call('GET', `/api/kids/${kids[0].id}/export`, { cookie: anna });
    expect(exported.body).toMatchObject({
      format: 'feenland-player',
      version: 1,
      player: { id: kids[0].id, name: 'Mia', groups: [{ name: 'The Hubers' }] },
      saves: [{ key: 'feenland.room', value: '{"bed":1}', rev: 1 }],
      events: [{ game: 'bakery', level: 'bakery-1', stars: 2, correct: 8, mistakes: 2 }],
    });
  });

  it('gives a grown-up their own player, kept out of every group', async () => {
    const { h, anna, groupId } = await family();
    const first = await h.call('GET', '/api/me/player', { cookie: anna });
    expect(first.body).toMatchObject({ name: 'Anna', kind: 'adult', username: null, groups: [] });
    const again = await h.call('GET', '/api/me/player', { cookie: anna });
    expect(again.body.id).toBe(first.body.id);
    const signedIn = await h.call('POST', '/api/me/player/token', {
      cookie: anna,
      body: { label: 'Whiteboard' },
    });
    expect(signedIn.body.player.id).toBe(first.body.id);
    await h.call('POST', '/api/players/me/events', {
      token: signedIn.body.token,
      body: {
        events: [
          {
            game: 'bakery',
            level: 'bakery-1',
            startedAt: h.now - 1000,
            seconds: 30,
            correct: 5,
            mistakes: 0,
            stars: 3,
          },
        ],
      },
    });
    const overview = await h.call('GET', `/api/groups/${groupId}/overview`, { cookie: anna });
    expect(overview.body.kids.map((k: { name: string }) => k.name)).toEqual(['Leo', 'Mia']);
    expect(overview.body.kids.every((k: { rounds: number }) => k.rounds === 0)).toBe(true);
  });

  it('deletes an account: sole groups and their kids go, shared groups pass to the co-owner', async () => {
    const { h, anna, groupId } = await family();
    const solo = await h.call('POST', '/api/groups', {
      cookie: anna,
      body: { kind: 'classroom', name: '2b' },
    });
    await h.call('POST', `/api/groups/${solo.body.id}/kids`, {
      cookie: anna,
      body: { kids: [{ name: 'Ida' }] },
    });
    const invite = await h.call('POST', `/api/groups/${groupId}/invites`, {
      cookie: anna,
      body: {},
    });
    const ben = await h.signUp('Ben', 'ben@example.com');
    await h.call('POST', `/api/invites/${invite.body.code}`, { cookie: ben });
    await h.call('GET', '/api/me/player', { cookie: anna });

    const deleted = await h.call('DELETE', '/api/account', { cookie: anna });
    expect(deleted.status).toBe(204);
    expect(deleted.headers.getSetCookie().join()).toContain('Max-Age=0');

    const users = h.db.sqlite.prepare('SELECT name FROM "user"').all();
    expect(users).toEqual([{ name: 'Ben' }]);
    const players = h.db.sqlite.prepare('SELECT name FROM player ORDER BY name').all();
    expect(players).toEqual([{ name: 'Leo' }, { name: 'Mia' }]);
    const bens = await h.call('GET', '/api/groups', { cookie: ben });
    expect(bens.body.groups.map((g: { name: string; role: string }) => [g.name, g.role])).toEqual([
      ['The Hubers', 'owner'],
    ]);
    const stale = await h.call('GET', '/api/groups', { cookie: anna });
    expect(stale.status).toBe(401);
  });

  it('answers unknown paths and methods with JSON errors', async () => {
    const { h, anna } = await family();
    expect(await h.call('GET', '/api/nothing', { cookie: anna })).toMatchObject({
      status: 404,
      body: { error: 'not_found' },
    });
    expect(await h.call('PUT', '/api/groups', { cookie: anna, body: {} })).toMatchObject({
      status: 405,
      body: { error: 'method_not_allowed' },
    });
  });

  it('keeps accounts closed until the secret is set', async () => {
    const h = accountsHarness();
    const { default: worker } = await import('../index');
    const response = await worker.fetch(new Request(`${ORIGIN}/api/auth/get-session`), {
      ACCOUNTS: h.db,
    });
    expect(response.status).toBe(503);
  });
});
