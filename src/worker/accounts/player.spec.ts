// @vitest-environment node
import { accountsHarness } from './testing/harness';

type Kid = { id: string; name: string; username: string; pattern: number[] };

async function classroom() {
  const h = accountsHarness();
  const teacher = await h.signUp('Frau Berg', 'berg@example.com');
  const group = await h.call('POST', '/api/groups', {
    cookie: teacher,
    body: { kind: 'classroom', name: 'Class 2b' },
  });
  const added = await h.call('POST', `/api/groups/${group.body.id}/kids`, {
    cookie: teacher,
    body: { kids: [{ name: 'Mia' }, { name: 'Leo' }, { name: 'Ida' }] },
  });
  const kids = added.body.kids as Kid[];
  const login = async (kid: Kid) =>
    (
      await h.call('POST', '/api/players/login', {
        body: { username: kid.username, pattern: kid.pattern },
      })
    ).body.token as string;
  return { h, teacher, groupId: group.body.id as string, kids, login };
}

/** A different, valid pattern than the kid's. */
const wrong = (pattern: readonly number[]) =>
  pattern.join() === '0,1,2,5' ? [0, 1, 2, 4] : [0, 1, 2, 5];

const round = (startedAt: number, patch: Record<string, unknown> = {}) => ({
  game: 'bakery',
  level: 'bakery-2',
  startedAt,
  seconds: 60,
  correct: 9,
  mistakes: 1,
  stars: 2,
  ...patch,
});

describe('Players', () => {
  it('logs a kid in with username and pattern lock, scoped to that one profile', async () => {
    const { h, kids } = await classroom();
    const [mia] = kids as [Kid];
    const login = await h.call('POST', '/api/players/login', {
      body: { username: mia.username, pattern: mia.pattern, label: 'iPad 3' },
    });
    expect(login.status).toBe(200);
    expect(login.body.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(login.body.player).toMatchObject({
      id: mia.id,
      name: 'Mia',
      kind: 'child',
      groups: [{ kind: 'classroom', name: 'Class 2b' }],
    });
    const me = await h.call('GET', '/api/players/me', { token: login.body.token });
    expect(me.body.id).toBe(mia.id);
    const stored = h.db.sqlite.prepare('SELECT hash, label, kind FROM player_token').all();
    expect(stored).toEqual([
      { hash: expect.stringMatching(/^[0-9a-f]{64}$/), label: 'iPad 3', kind: 'player' },
    ]);
    expect(JSON.stringify(stored)).not.toContain(login.body.token);
  });

  it('locks a username for 15 minutes after 5 wrong patterns', async () => {
    const { h, kids, teacher } = await classroom();
    const [mia] = kids as [Kid];
    const attempt = (pattern: readonly number[]) =>
      h.call('POST', '/api/players/login', { body: { username: mia.username, pattern } });
    for (let i = 0; i < 4; i++) {
      expect((await attempt(wrong(mia.pattern))).body).toEqual({ error: 'wrong_login' });
    }
    const fifth = await attempt(wrong(mia.pattern));
    expect(fifth.status).toBe(429);
    expect(fifth.body).toEqual({ error: 'locked', retryAfter: 900 });
    expect(fifth.headers.get('Retry-After')).toBe('900');
    // Even the right pattern waits out the lock.
    h.advance(10 * 60_000);
    const right = await attempt(mia.pattern);
    expect(right.body).toEqual({ error: 'locked', retryAfter: 300 });
    h.advance(5 * 60_000);
    expect((await attempt(mia.pattern)).status).toBe(200);
    // A grown-up's reset also lifts a lock.
    for (let i = 0; i < 5; i++) await attempt(wrong(mia.pattern));
    const reset = await h.call('POST', `/api/kids/${mia.id}/pattern`, {
      cookie: teacher,
      body: {},
    });
    expect(reset.body.pattern).toHaveLength(4);
    expect((await attempt(reset.body.pattern)).status).toBe(200);
  });

  it('answers an unknown username like a wrong password, and locks it too', async () => {
    const { h } = await classroom();
    const attempt = () =>
      h.call('POST', '/api/players/login', {
        body: { username: 'ghost-123', pattern: [0, 1, 2, 5] },
      });
    for (let i = 0; i < 4; i++) expect((await attempt()).body).toEqual({ error: 'wrong_login' });
    expect((await attempt()).status).toBe(429);
    const bad = await h.call('POST', '/api/players/login', {
      body: { username: 'ghost-123', pattern: [0, 2, 5, 8] },
    });
    expect(bad).toMatchObject({ status: 400, body: { error: 'invalid_pattern' } });
    const pictures = await h.call('POST', '/api/players/login', {
      body: { username: 'ghost-123', pictures: [4, 0, 9] },
    });
    expect(pictures).toMatchObject({ status: 400, body: { error: 'invalid_pattern' } });
  });

  it('connects another device with a single-use 6-digit code that lasts 10 minutes', async () => {
    const { h, teacher, kids } = await classroom();
    const [mia, leo] = kids as [Kid, Kid];
    const pairing = await h.call('POST', `/api/kids/${mia.id}/pairing`, {
      cookie: teacher,
      body: {},
    });
    expect(pairing.body.code).toMatch(/^\d{6}$/);
    expect(pairing.body.expiresAt).toBe(new Date(h.now + 10 * 60_000).toISOString());
    const used = await h.call('POST', '/api/players/login', { body: { code: pairing.body.code } });
    expect(used.body.player.id).toBe(mia.id);
    const reused = await h.call('POST', '/api/players/login', {
      body: { code: pairing.body.code },
    });
    expect(reused).toMatchObject({ status: 401, body: { error: 'wrong_code' } });

    const late = await h.call('POST', `/api/kids/${leo.id}/pairing`, { cookie: teacher, body: {} });
    h.advance(10 * 60_000 + 1);
    const expired = await h.call('POST', '/api/players/login', { body: { code: late.body.code } });
    expect(expired.status).toBe(401);
  });

  it('locks code guessing per network after 5 misses', async () => {
    const { h } = await classroom();
    const guess = (ip: string) =>
      h.call('POST', '/api/players/login', {
        body: { code: '000000' },
        headers: { 'CF-Connecting-IP': ip },
      });
    for (let i = 0; i < 4; i++) expect((await guess('198.51.100.7')).status).toBe(401);
    expect((await guess('198.51.100.7')).status).toBe(429);
    expect((await guess('198.51.100.8')).status).toBe(401);
    const keys = h.db.sqlite.prepare('SELECT key FROM login_attempt').all();
    expect(JSON.stringify(keys)).not.toContain('198.51.100');
  });

  it('revokes a token on logout and when a grown-up removes the device', async () => {
    const { h, teacher, kids, login } = await classroom();
    const [mia] = kids as [Kid];
    const first = await login(mia);
    expect((await h.call('POST', '/api/players/logout', { token: first })).status).toBe(204);
    expect(await h.call('GET', '/api/players/me', { token: first })).toMatchObject({
      status: 401,
      body: { error: 'invalid_token' },
    });

    const second = await login(mia);
    const tokens = await h.call('GET', `/api/kids/${mia.id}/tokens`, { cookie: teacher });
    expect(tokens.body.tokens).toHaveLength(1);
    expect(tokens.body.tokens[0]).not.toHaveProperty('hash');
    const revoked = await h.call(
      'DELETE',
      `/api/kids/${mia.id}/tokens/${tokens.body.tokens[0].id}`,
      {
        cookie: teacher,
      },
    );
    expect(revoked.status).toBe(204);
    expect((await h.call('GET', '/api/players/me', { token: second })).status).toBe(401);
    expect((await h.call('GET', '/api/players/me')).body).toEqual({ error: 'token_required' });
  });

  it('records when a token was last used', async () => {
    const { h, kids, login } = await classroom();
    const token = await login(kids[0] as Kid);
    h.advance(60 * 60_000);
    await h.call('GET', '/api/players/me', { token });
    const used = h.db.sqlite.prepare('SELECT last_used_at FROM player_token').get();
    expect(used).toEqual({ last_used_at: h.now });
  });

  it('lets a kid change their look and pattern lock, but not what grown-ups own', async () => {
    const { h, kids, login } = await classroom();
    const [mia] = kids as [Kid];
    const token = await login(mia);
    const avatar = {
      v: 2,
      kind: 'fairy',
      figure: 'boy',
      skin: '#a2663f',
      eyes: '#3d8c4e',
      hair: 'afro',
      hairColour: '#231c18',
      freckles: false,
      glasses: 'round',
      top: 'leaves',
      topColour: '#5cae58',
      bottom: 'shorts',
      bottomColour: '#3f8a45',
      shoes: 'leafBoots',
      shoesColour: '#8a5a3b',
      cape: 'leafCape',
      capeColour: '#5cae58',
      gear: false,
      held: 'lantern',
      hat: 'wizard',
      wings: 'dragonfly',
      wingColour: '#b9f0c8',
      dragon: 'water',
      dragonColour: '#3e63dd',
    };
    const looked = await h.call('PATCH', '/api/players/me', {
      token,
      body: { avatar, colour: 'orange', readAloud: false },
    });
    expect(looked.body).toMatchObject({ avatar, colour: 'orange', readAloud: false });
    for (const field of ['name', 'username', 'age', 'gender', 'classYear', 'birthMonth']) {
      const refused = await h.call('PATCH', '/api/players/me', { token, body: { [field]: 'x' } });
      expect(refused).toMatchObject({ status: 403, body: { error: 'grown_up_only', field } });
    }
    const wrongCurrent = await h.call('PATCH', '/api/players/me', {
      token,
      body: { pattern: { current: wrong(mia.pattern), next: [6, 4, 2, 5, 8] } },
    });
    expect(wrongCurrent).toMatchObject({ status: 403, body: { error: 'wrong_pattern' } });
    const jumped = await h.call('PATCH', '/api/players/me', {
      token,
      body: { pattern: { current: mia.pattern, next: [6, 2, 5, 8] } },
    });
    expect(jumped).toMatchObject({ status: 400, body: { error: 'invalid_pattern' } });
    const changed = await h.call('PATCH', '/api/players/me', {
      token,
      body: { pattern: { current: mia.pattern, next: [6, 4, 2, 5, 8] } },
    });
    expect(changed.status).toBe(200);
    const relog = await h.call('POST', '/api/players/login', {
      body: { username: mia.username, pattern: [6, 4, 2, 5, 8] },
    });
    expect(relog.status).toBe(200);
    const old = await h.call('POST', '/api/players/login', {
      body: { username: mia.username, pattern: mia.pattern },
    });
    expect(old).toMatchObject({ status: 401, body: { error: 'wrong_login' } });
  });

  it('syncs saves by revision: pull everything, push, then pull only what changed', async () => {
    const { h, kids, login } = await classroom();
    const [mia, leo] = kids as [Kid, Kid];
    const tablet = await login(mia);
    const phone = await login(mia);
    const empty = await h.call('GET', '/api/players/me/saves', { token: tablet });
    expect(empty.body).toEqual({ docs: [], rev: 0 });

    const pushed = await h.call('PUT', '/api/players/me/saves', {
      token: tablet,
      body: {
        docs: [
          { key: 'feenland.bakery.v1', value: '{"stars":3}' },
          { key: 'feenland.room', value: '{"bed":"blue"}' },
        ],
      },
    });
    expect(pushed.body).toEqual({
      rev: 1,
      docs: [
        { key: 'feenland.bakery.v1', rev: 1 },
        { key: 'feenland.room', rev: 1 },
      ],
    });
    h.advance(1000);
    await h.call('PUT', '/api/players/me/saves', {
      token: phone,
      body: { docs: [{ key: 'feenland.room', value: null }] },
    });

    const all = await h.call('GET', '/api/players/me/saves', { token: tablet });
    expect(all.body.rev).toBe(2);
    expect(all.body.docs).toEqual([
      {
        key: 'feenland.bakery.v1',
        value: '{"stars":3}',
        rev: 1,
        updatedAt: new Date(h.now - 1000).toISOString(),
      },
      { key: 'feenland.room', value: null, rev: 2, updatedAt: new Date(h.now).toISOString() },
    ]);
    const since = await h.call('GET', '/api/players/me/saves?since=1', { token: tablet });
    expect(since.body.docs.map((d: { key: string }) => d.key)).toEqual(['feenland.room']);

    // Another child's saves stay apart.
    const leos = await h.call('GET', '/api/players/me/saves', { token: await login(leo) });
    expect(leos.body).toEqual({ docs: [], rev: 0 });
    expect((await h.call('GET', '/api/players/me/saves?since=-1', { token: tablet })).status).toBe(
      400,
    );
  });

  it('keeps saves within 500 keys and 1 MB per push', async () => {
    const { h, kids, login } = await classroom();
    const token = await login(kids[0] as Kid);
    const docs = (from: number, count: number) =>
      Array.from({ length: count }, (_, i) => ({ key: `feenland.k${from + i}`, value: '1' }));
    for (let from = 0; from < 500; from += 200) {
      const status = (
        await h.call('PUT', '/api/players/me/saves', {
          token,
          body: { docs: docs(from, Math.min(200, 500 - from)) },
        })
      ).status;
      expect(status).toBe(200);
    }
    const over = await h.call('PUT', '/api/players/me/saves', {
      token,
      body: { docs: docs(500, 1) },
    });
    expect(over).toMatchObject({ status: 413, body: { error: 'too_many_keys' } });
    const rewrite = await h.call('PUT', '/api/players/me/saves', {
      token,
      body: { docs: docs(0, 1) },
    });
    expect(rewrite.status).toBe(200);
    const big = 'x'.repeat(250 * 1024);
    const huge = await h.call('PUT', '/api/players/me/saves', {
      token,
      body: { docs: [0, 1, 2, 3, 4].map((i) => ({ key: `feenland.k${i}`, value: big })) },
    });
    expect(huge).toMatchObject({ status: 413, body: { error: 'too_large' } });
  });

  it('stores play history once per round and builds the group overview from it', async () => {
    const { h, teacher, groupId, kids, login } = await classroom();
    const [mia, leo] = kids as [Kid, Kid];
    const miaToken = await login(mia);
    const day = 24 * 3600_000;
    const events = [
      round(h.now - 2 * day, { stars: 1 }),
      round(h.now - day, { stars: 3, mistakes: 0 }),
      round(h.now - 3600_000, { level: 'bakery-3', seconds: 120 }),
      round(h.now - 10 * day, { level: 'bakery-1' }),
    ];
    const pushed = await h.call('POST', '/api/players/me/events', {
      token: miaToken,
      body: { events },
    });
    expect(pushed.status).toBe(204);
    // A resend after a dropped connection does not count twice.
    await h.call('POST', '/api/players/me/events', { token: miaToken, body: { events } });
    await h.call('POST', '/api/players/me/events', {
      token: await login(leo),
      body: { events: [round(h.now - 3 * day, { game: 'crocodile', level: 'crocodile-1' })] },
    });

    const me = await h.call('GET', '/api/players/me', { token: miaToken });
    expect(me.body.lastPlayedAt).toBe(new Date(h.now - 3600_000 + 120_000).toISOString());

    const overview = await h.call('GET', `/api/groups/${groupId}/overview?days=7`, {
      cookie: teacher,
    });
    expect(overview.status).toBe(200);
    expect(overview.body.from).toBe(new Date(h.now - 7 * day).toISOString());
    expect(overview.body.to).toBe(new Date(h.now).toISOString());
    const miaRow = overview.body.kids.find((k: { id: string }) => k.id === mia.id);
    expect(miaRow).toMatchObject({ name: 'Mia', seconds: 240, rounds: 3, stars: 5 });
    expect(miaRow.levels).toEqual([
      {
        game: 'bakery',
        level: 'bakery-3',
        rounds: 1,
        seconds: 120,
        correct: 9,
        mistakes: 1,
        bestStars: 2,
        lastPlayedAt: new Date(h.now - 3600_000).toISOString(),
      },
      {
        game: 'bakery',
        level: 'bakery-2',
        rounds: 2,
        seconds: 120,
        correct: 18,
        mistakes: 1,
        bestStars: 3,
        lastPlayedAt: new Date(h.now - day).toISOString(),
      },
    ]);
    const leoRow = overview.body.kids.find((k: { id: string }) => k.id === leo.id);
    expect(leoRow).toMatchObject({ rounds: 1, levels: [{ game: 'crocodile' }] });
    const ida = overview.body.kids.find((k: { name: string }) => k.name === 'Ida');
    expect(ida).toMatchObject({ seconds: 0, rounds: 0, stars: 0, levels: [] });

    const month = await h.call('GET', `/api/groups/${groupId}/overview?days=30`, {
      cookie: teacher,
    });
    expect(month.body.kids.find((k: { id: string }) => k.id === mia.id).rounds).toBe(4);
    // Without `stars=1` the answer is the one older apps know.
    expect(month.body.kids.some((k: object) => 'savedStars' in k)).toBe(false);
    const tooLong = await h.call('GET', `/api/groups/${groupId}/overview?days=365`, {
      cookie: teacher,
    });
    expect(tooLong.status).toBe(400);
    const tooMany = await h.call('POST', '/api/players/me/events', {
      token: miaToken,
      body: { events: Array.from({ length: 101 }, () => round(h.now)) },
    });
    expect(tooMany.status).toBe(400);
  });

  it('adds the saved stars of each child when the skill report asks for them', async () => {
    const { h, teacher, groupId, kids, login } = await classroom();
    const [mia, leo] = kids as [Kid, Kid];
    const save = async (kid: Kid, value: string) =>
      h.call('PUT', '/api/players/me/saves', {
        token: await login(kid),
        body: { docs: [{ key: 'feenland.progress', value }] },
      });
    const stars = { 'bakery-1': 3, 'clock-2': 1, 'bakery-3': 0, 'bakery-4': 9, 'bad id!': 2 };
    const saved = await save(mia, JSON.stringify({ version: 1, mastered: [], stars }));
    expect(saved.status).toBe(200);
    await save(leo, 'not JSON');
    const overview = await h.call('GET', `/api/groups/${groupId}/overview?days=30&stars=1`, {
      cookie: teacher,
    });
    expect(overview.status).toBe(200);
    const starsOf = (name: string) =>
      overview.body.kids.find((k: { name: string }) => k.name === name).savedStars;
    expect(starsOf('Mia')).toEqual({ 'bakery-1': 3, 'clock-2': 1 });
    expect(starsOf('Leo')).toEqual({});
    expect(starsOf('Ida')).toEqual({});
  });

  it('gives a classroom device the roster and nothing else', async () => {
    const { h, teacher, groupId } = await classroom();
    const device = await h.call('POST', `/api/groups/${groupId}/device`, {
      cookie: teacher,
      body: { label: 'iPad cart 1' },
    });
    expect(device.body.deviceToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const roster = await h.call('GET', '/api/devices/roster', { token: device.body.deviceToken });
    expect(roster.body.group).toEqual({ id: groupId, name: 'Class 2b' });
    expect(roster.body.kids).toHaveLength(3);
    expect(Object.keys(roster.body.kids[0]).sort()).toEqual(['avatar', 'id', 'name', 'username']);
    // The device token is no player token.
    const asPlayer = await h.call('GET', '/api/players/me', { token: device.body.deviceToken });
    expect(asPlayer.status).toBe(401);
    const group = await h.call('GET', `/api/groups/${groupId}`, { cookie: teacher });
    expect(group.body.devices).toMatchObject([{ id: device.body.id, label: 'iPad cart 1' }]);

    const removed = await h.call('DELETE', `/api/devices/${device.body.id}`, { cookie: teacher });
    expect(removed.status).toBe(204);
    const after = await h.call('GET', '/api/devices/roster', { token: device.body.deviceToken });
    expect(after.status).toBe(401);
    // A player token does not open the roster either.
    const kid = await h.call('GET', '/api/devices/roster', {
      token: (await h.call('POST', '/api/me/player/token', { cookie: teacher, body: {} })).body
        .token,
    });
    expect(kid.status).toBe(401);
  });

  it('does not let another grown-up remove a classroom device', async () => {
    const { h, teacher, groupId } = await classroom();
    const device = await h.call('POST', `/api/groups/${groupId}/device`, {
      cookie: teacher,
      body: {},
    });
    const other = await h.signUp('Otto', 'otto@example.com');
    expect(
      (await h.call('DELETE', `/api/devices/${device.body.id}`, { cookie: other })).status,
    ).toBe(404);
    const roster = await h.call('GET', '/api/devices/roster', { token: device.body.deviceToken });
    expect(roster.status).toBe(200);
  });
});
