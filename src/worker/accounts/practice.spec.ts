// @vitest-environment node
import { PICKS_KEY } from '../../app/core/accounts/practice-picks';
import { accountsHarness } from './testing/harness';

const DAY = 24 * 3600_000;
type Kid = { id: string; username: string; pattern: number[] };

async function setUp() {
  const h = accountsHarness();
  const make = async (cookie: string, kind: string, names: string[]) => {
    const group = await h.call('POST', '/api/groups', { cookie, body: { kind, name: kind } });
    const added = await h.call('POST', `/api/groups/${group.body.id}/kids`, {
      cookie,
      body: { kids: names.map((name) => ({ name })) },
    });
    return { id: group.body.id as string, kids: added.body.kids as Kid[] };
  };
  const berg = await h.signUp('Frau Berg', 'berg@example.com');
  const klass = await make(berg, 'classroom', ['Ida', 'Leo', 'Mia']);
  const [ida, leo, mia] = klass.kids as [Kid, Kid, Kid];
  const login = async (kid: Kid) =>
    (
      await h.call('POST', '/api/players/login', {
        body: { username: kid.username, pattern: kid.pattern },
      })
    ).body.token as string;
  const pick = (kids: Record<string, unknown>, cookie = berg, id = klass.id) =>
    h.call('PUT', `/api/groups/${id}/practice`, { cookie, body: { kids } });
  const look = async (cookie = berg, id = klass.id) =>
    (await h.call('GET', `/api/groups/${id}/practice`, { cookie })).body.kids;
  return { h, berg, make, klass, ida, leo, mia, login, pick, look };
}

describe('Practise this week', () => {
  it('puts a class’s picks into every child’s saves, which their devices pull', async () => {
    const { h, ida, leo, mia, login, pick, look, klass } = await setUp();
    const token = await login(mia);
    await h.call('PUT', '/api/players/me/saves', {
      token,
      body: { docs: [{ key: 'feenland.progress', value: '{}' }] },
    });
    const set = await pick({ [mia.id]: ['zr2-31', 'clock-2', 'clock-2'], [leo.id]: ['clock-2'] });
    expect(set.status).toBe(200);
    expect(await look()).toMatchObject([
      { id: ida.id, name: 'Ida', picks: [] },
      { id: leo.id, picks: [{ level: 'clock-2', played: false }] },
      { id: mia.id, picks: [{ level: 'zr2-31' }, { level: 'clock-2' }] },
    ]);
    const pull = await h.call('GET', '/api/players/me/saves?since=1', { token });
    expect(pull.body.rev).toBe(2);
    expect(pull.body.docs).toHaveLength(1);
    expect(pull.body.docs[0]).toMatchObject({ key: PICKS_KEY, rev: 2 });
    expect(JSON.parse(pull.body.docs[0].value)).toEqual({
      version: 1,
      picks: ['zr2-31', 'clock-2'].map((level) => ({ level, by: klass.id, at: h.now })),
    });
  });

  it('knows what was played since it was picked, and not what came before', async () => {
    const { h, mia, login, pick, look } = await setUp();
    const token = await login(mia);
    const play = (level: string) =>
      h.call('POST', '/api/players/me/events', {
        token,
        body: {
          events: [
            {
              game: 'clock',
              level,
              startedAt: h.now,
              seconds: 60,
              correct: 9,
              mistakes: 1,
              stars: 2,
            },
          ],
        },
      });
    await play('clock-1');
    h.advance(60_000);
    await pick({ [mia.id]: ['clock-1', 'clock-2'] });
    h.advance(60_000);
    await play('clock-2');
    expect((await look())[2].picks).toMatchObject([
      { level: 'clock-1', played: false },
      { level: 'clock-2', played: true },
    ]);
  });

  it('keeps the day of a pick that stays, and lets it go after a week', async () => {
    const { h, mia, pick, look } = await setUp();
    await pick({ [mia.id]: ['clock-1'] });
    h.advance(5 * DAY);
    await pick({ [mia.id]: ['clock-1', 'clock-2'] });
    h.advance(2 * DAY);
    expect((await look())[2].picks).toMatchObject([{ level: 'clock-2' }]);
    await pick({ [mia.id]: [] });
    expect((await look())[2].picks).toEqual([]);
  });

  it('keeps a family’s picks and a class’s apart', async () => {
    const { h, mia, pick, look, make } = await setUp();
    const papa = await h.signUp('Papa', 'papa@example.com');
    const family = await make(papa, 'family', ['Ben']);
    h.db.sqlite
      .prepare('INSERT INTO group_member (group_id, player_id, created_at) VALUES (?, ?, 0)')
      .run(family.id, mia.id);
    await pick({ [mia.id]: ['clock-1'] });
    await pick({ [mia.id]: ['mine-2'] }, papa, family.id);
    expect((await look())[2].picks).toMatchObject([{ level: 'clock-1' }]);
    const home = await look(papa, family.id);
    expect(home.find((kid: { id: string }) => kid.id === mia.id).picks).toMatchObject([
      { level: 'mine-2' },
    ]);
  });

  it('keeps both when a parent and a teacher save at the same moment', async () => {
    const { h, mia, pick, look, make } = await setUp();
    const papa = await h.signUp('Papa', 'papa@example.com');
    const family = await make(papa, 'family', ['Ben']);
    h.db.sqlite
      .prepare('INSERT INTO group_member (group_id, player_id, created_at) VALUES (?, ?, 0)')
      .run(family.id, mia.id);
    await Promise.all([
      pick({ [mia.id]: ['clock-1'] }),
      pick({ [mia.id]: ['mine-2'] }, papa, family.id),
    ]);
    expect((await look())[2].picks).toMatchObject([{ level: 'clock-1' }]);
    const home = await look(papa, family.id);
    expect(home.find((kid: { id: string }) => kid.id === mia.id).picks).toMatchObject([
      { level: 'mine-2' },
    ]);
  });

  it('writes over a save that is not readable', async () => {
    const { h, mia, pick, look } = await setUp();
    await pick({ [mia.id]: ['clock-1'] });
    for (const value of ['not json', '{"picks":[7,"x"]}', '{"picks":3}', null]) {
      h.db.sqlite.prepare('UPDATE save_doc SET value = ? WHERE key = ?').run(value, PICKS_KEY);
      expect((await pick({ [mia.id]: ['clock-2'] })).status).toBe(200);
      expect((await look())[2].picks).toMatchObject([{ level: 'clock-2' }]);
    }
  });

  it('lets only the grown-ups of a group pick, for its own children', async () => {
    const { h, klass, mia, pick, make } = await setUp();
    const papa = await h.signUp('Papa', 'papa@example.com');
    const family = await make(papa, 'family', ['Ben']);
    expect((await pick({ [mia.id]: ['clock-1'] }, papa)).status).toBe(404);
    expect((await pick({ [mia.id]: ['clock-1'] }, papa, family.id)).status).toBe(404);
    const read = await h.call('GET', `/api/groups/${klass.id}/practice`, { cookie: papa });
    expect(read.status).toBe(404);
    expect((await h.call('GET', `/api/groups/${klass.id}/practice`)).status).toBe(401);
  });

  it('refuses what is not a short list of levels', async () => {
    const { h, berg, klass, mia, pick } = await setUp();
    const seven = Array.from({ length: 7 }, (_, n) => `clock-${n + 1}`);
    for (const [levels, error] of [
      [seven, 'too_many_levels'],
      ['clock-1', 'invalid_levels'],
      [['<script>'], 'invalid_level'],
      [[7], 'invalid_level'],
    ] as const)
      expect(await pick({ [mia.id]: levels })).toMatchObject({ status: 400, body: { error } });
    expect((await pick({})).body.error).toBe('invalid_kids');
    expect((await pick({ mia: [] })).body.error).toBe('invalid_id');
    const none = await h.call('PUT', `/api/groups/${klass.id}/practice`, {
      cookie: berg,
      body: {},
    });
    expect(none.body.error).toBe('invalid_kids');
  });
});
