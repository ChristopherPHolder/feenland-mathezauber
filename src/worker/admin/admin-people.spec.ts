import { describe, expect, it } from 'vite-plus/test';
import type { AdminDirectory } from '../../app/core/accounts/admin-people';
import { accountsHarness, type CallOptions } from '../accounts/testing/harness';
import { handleAdminPeople } from './admin-people';

const PEOPLE = '/api/admin/people';

/** The owner, a family of Anna's with Mia and Leo, and Anna's class 2b with Mia. */
async function town() {
  const h = accountsHarness();
  const cookies = {
    owner: await h.signUp('Christopher', 'owner@example.com'),
    anna: await h.signUp('Anna', 'anna@example.com'),
    ben: await h.signUp('Ben', 'ben@example.com'),
  };
  const idOf = async (email: string) =>
    (await h.db
      .prepare('SELECT id FROM "user" WHERE email = ?')
      .bind(email)
      .first<{ id: string }>())!.id;
  const ids = {
    owner: await idOf('owner@example.com'),
    anna: await idOf('anna@example.com'),
    ben: await idOf('ben@example.com'),
  };
  const make = async (kind: string, name: string) =>
    (await h.call('POST', '/api/groups', { cookie: cookies.anna, body: { kind, name } })).body
      .id as string;
  const family = await make('family', 'The Ottos');
  const classroom = await make('classroom', 'Class 2b');
  const added = await h.call('POST', `/api/groups/${family}/kids`, {
    cookie: cookies.anna,
    body: { kids: [{ name: 'Mia' }, { name: 'Özlem' }] },
  });
  const [mia, oezlem] = added.body.kids as { id: string; username: string; pattern: number[] }[];

  const env = { ...h.env, ADMIN_USER_IDS: ids.owner };
  const admin = async (
    method: string,
    path = '',
    options: CallOptions = { cookie: cookies.owner },
  ) => {
    const response = await handleAdminPeople(
      h.request(method, `${PEOPLE}${path}`, options),
      env,
      h.now,
    );
    const text = await response.text();
    // oxlint-disable-next-line typescript/no-explicit-any -- specs read whatever came back
    return { status: response.status, response, body: (text ? JSON.parse(text) : null) as any };
  };
  const invite = async (cookie: string) => {
    const { body } = await h.call('POST', `/api/groups/${family}/invites`, {
      cookie: cookies.anna,
      body: {},
    });
    return h.call('POST', `/api/invites/${body.code}`, { cookie, body: {} });
  };
  return { h, env, cookies, ids, family, classroom, mia, oezlem, admin, invite };
}

describe('The people admin', () => {
  it('is an unknown path to everyone but the owner, for reading and for changing', async () => {
    const t = await town();
    const paths: [string, string][] = [
      ['GET', ''],
      ['GET', `/kids/${t.mia.id}`],
      ['DELETE', `/kids/${t.mia.id}`],
      ['DELETE', `/groups/${t.family}`],
      ['DELETE', `/grown-ups/${t.ids.ben}`],
      ['PUT', `/groups/${t.family}/grown-ups/${t.ids.ben}`],
    ];
    for (const [method, path] of paths) {
      for (const cookie of [undefined, t.cookies.ben, 'better-auth.session_token=forged']) {
        const answer = await t.admin(method, path, { cookie });
        expect(answer.status).toBe(404);
        expect(answer.body).toEqual({ error: 'not_found' });
      }
    }
    // Without the secret nobody is the owner.
    const unset = await handleAdminPeople(
      t.h.request('GET', PEOPLE, { cookie: t.cookies.owner }),
      t.h.env,
    );
    expect(unset.status).toBe(404);
    // Nothing changed.
    const { body } = await t.admin('GET');
    expect([body.groups.total, body.grownUps.total, body.kids.total]).toEqual([2, 3, 2]);
  });

  it('refuses a change that another site asks for', async () => {
    const t = await town();
    const answer = await t.admin('DELETE', `/kids/${t.mia.id}`, {
      cookie: t.cookies.owner,
      origin: 'https://elsewhere.example',
    });
    expect(answer.status).toBe(403);
    expect((await t.admin('GET', `/kids/${t.mia.id}`)).status).toBe(200);
  });

  it('lists and finds groups, grown-ups and children, privately', async () => {
    const t = await town();
    const all = await t.admin('GET');
    expect(all.response.headers.get('Cache-Control')).toBe('private, no-store');
    const directory = all.body as AdminDirectory;
    expect(directory.groups.items.map((g) => [g.name, g.kind, g.grownUps, g.kids])).toEqual([
      ['Class 2b', 'classroom', ['Anna'], 0],
      ['The Ottos', 'family', ['Anna'], 2],
    ]);
    expect(directory.grownUps.items[0]).toMatchObject({
      name: 'Anna',
      email: 'anna@example.com',
      groups: [{ name: 'The Ottos' }, { name: 'Class 2b' }],
    });
    expect(directory.loose).toEqual({ total: 0, items: [] });
    // Nothing a login needs leaves the database.
    expect(JSON.stringify(directory)).not.toMatch(/pbkdf2|hash|password|token|avatar/i);

    const find = async (q: string) =>
      (await t.admin('GET', `?q=${encodeURIComponent(q)}`)).body as AdminDirectory;
    expect((await find('ANNA@')).groups.total).toBe(2);
    expect((await find('özlem')).kids.items.map((kid) => kid.id)).toEqual([t.oezlem.id]);
    expect((await find(t.mia.username)).kids.items.map((kid) => kid.id)).toEqual([t.mia.id]);
    // A search is text, never a pattern.
    expect((await find('%')).kids.total).toBe(0);

    const first = (await t.admin('GET', '?limit=1')).body as AdminDirectory;
    expect(first.grownUps.items).toHaveLength(1);
    expect(first.grownUps.total).toBe(3);
  });

  it('takes a child out of one group, keeps them, and can put them back', async () => {
    const t = await town();
    expect((await t.admin('PUT', `/groups/${t.classroom}/kids/${t.mia.id}`)).status).toBe(204);
    let group = (await t.admin('GET', `/groups/${t.family}`)).body;
    expect(group.kids.map((k: { onlyHere: boolean }) => k.onlyHere)).toEqual([false, true]);

    expect((await t.admin('DELETE', `/groups/${t.family}/kids/${t.mia.id}`)).status).toBe(204);
    expect((await t.admin('GET', `/kids/${t.mia.id}`)).body.groups).toMatchObject([
      { name: 'Class 2b' },
    ]);
    expect((await t.admin('DELETE', `/groups/${t.classroom}/kids/${t.mia.id}`)).status).toBe(204);
    expect((await t.admin('DELETE', `/groups/${t.classroom}/kids/${t.mia.id}`)).status).toBe(404);

    // In no group now, but the login card still works.
    expect((await t.admin('GET')).body.loose.items).toMatchObject([{ id: t.mia.id, groups: [] }]);
    const login = await t.h.call('POST', '/api/players/login', {
      body: { username: t.mia.username, pattern: t.mia.pattern, label: 'iPad' },
    });
    expect(login.status).toBe(200);
    expect((await t.admin('GET', `/kids/${t.mia.id}`)).body.devices).toBe(1);

    expect((await t.admin('PUT', `/groups/${t.family}/kids/${t.mia.id}`)).status).toBe(204);
    group = (await t.admin('GET', `/groups/${t.family}`)).body;
    expect(group.kids).toHaveLength(2);
    expect((await t.admin('PUT', `/groups/${t.family}/kids/nobody`)).status).toBe(404);
  });

  it('takes a grown-up out, hands the group on and closes the ways back in', async () => {
    const t = await town();
    // Nobody else runs it yet.
    const alone = await t.admin('DELETE', `/groups/${t.family}/grown-ups/${t.ids.anna}`);
    expect([alone.status, alone.body.error]).toEqual([409, 'last_grown_up']);

    expect((await t.invite(t.cookies.ben)).status).toBe(200);
    const { body: open } = await t.h.call('POST', `/api/groups/${t.family}/invites`, {
      cookie: t.cookies.anna,
      body: {},
    });
    const { body: device } = await t.h.call('POST', `/api/groups/${t.family}/device`, {
      cookie: t.cookies.anna,
      body: {},
    });

    expect((await t.admin('DELETE', `/groups/${t.family}/grown-ups/${t.ids.anna}`)).status).toBe(
      204,
    );
    expect((await t.admin('GET', `/groups/${t.family}`)).body.grownUps).toMatchObject([
      { id: t.ids.ben, role: 'owner' },
    ]);
    const anna = { cookie: t.cookies.anna };
    expect((await t.h.call('GET', `/api/groups/${t.family}`, anna)).status).toBe(404);
    expect(
      (await t.h.call('POST', `/api/invites/${open.code}`, { ...anna, body: {} })).status,
    ).toBe(404);
    expect(
      (await t.h.call('GET', '/api/devices/roster', { token: device.deviceToken })).status,
    ).toBe(401);
    // Her class is hers as before.
    expect((await t.admin('GET', `/grown-ups/${t.ids.anna}`)).body.groups).toMatchObject([
      { name: 'Class 2b', role: 'owner', alone: true },
    ]);

    expect((await t.admin('PUT', `/groups/${t.family}/grown-ups/${t.ids.anna}`)).status).toBe(204);
    expect((await t.admin('GET', `/groups/${t.family}`)).body.grownUps).toMatchObject([
      { id: t.ids.ben, role: 'owner' },
      { id: t.ids.anna, role: 'co-owner' },
    ]);
  });

  it('ends a pairing code when the grown-up behind it no longer has the child', async () => {
    const t = await town();
    await t.invite(t.cookies.ben);
    const codeFor = async (kidId: string, cookie: string) =>
      (await t.h.call('POST', `/api/kids/${kidId}/pairing`, { cookie, body: {} })).body
        .code as string;
    const use = async (code: string) =>
      (await t.h.call('POST', '/api/players/login', { body: { code } })).status;

    // Ben is taken out of the family; Anna still has Mia.
    const bens = await codeFor(t.mia.id, t.cookies.ben);
    const annas = await codeFor(t.mia.id, t.cookies.anna);
    await t.admin('DELETE', `/groups/${t.family}/grown-ups/${t.ids.ben}`);
    expect(await use(bens)).toBe(401);
    expect(await use(annas)).toBe(200);

    // The child is taken out of the family instead.
    const oezlems = await codeFor(t.oezlem.id, t.cookies.anna);
    await t.admin('DELETE', `/groups/${t.family}/kids/${t.oezlem.id}`);
    expect(await use(oezlems)).toBe(401);

    // The grown-up's whole account goes; Ben keeps the family with Mia.
    await t.admin('PUT', `/groups/${t.family}/grown-ups/${t.ids.ben}`);
    const last = await codeFor(t.mia.id, t.cookies.anna);
    await t.admin('DELETE', `/grown-ups/${t.ids.anna}`);
    expect((await t.admin('GET', `/kids/${t.mia.id}`)).status).toBe(200);
    expect(await use(last)).toBe(401);
  });

  it('deletes a child, a group and an account, each with what belongs to it', async () => {
    const t = await town();
    await t.admin('PUT', `/groups/${t.classroom}/kids/${t.mia.id}`);
    // Mia is in the class too, so only Özlem goes with the family.
    expect((await t.admin('DELETE', `/groups/${t.family}`)).status).toBe(204);
    expect((await t.admin('GET', `/kids/${t.oezlem.id}`)).status).toBe(404);
    expect((await t.admin('GET', `/kids/${t.mia.id}`)).status).toBe(200);
    expect((await t.admin('DELETE', `/groups/${t.family}`)).status).toBe(404);

    expect((await t.admin('DELETE', `/kids/${t.mia.id}`)).status).toBe(204);
    expect((await t.admin('GET', `/kids/${t.mia.id}`)).status).toBe(404);

    expect((await t.admin('DELETE', `/grown-ups/${t.ids.anna}`)).status).toBe(204);
    const { body } = await t.admin('GET');
    expect([body.groups.total, body.grownUps.total]).toEqual([0, 2]);
    expect((await t.h.call('GET', '/api/groups', { cookie: t.cookies.anna })).status).toBe(401);
  });

  it("never deletes an admin's account or a grown-up's own player", async () => {
    const t = await town();
    const own = await t.h.call('GET', '/api/me/player', { cookie: t.cookies.ben });
    expect((await t.admin('DELETE', `/kids/${own.body.id}`)).status).toBe(404);
    expect((await t.admin('GET', `/grown-ups/${t.ids.owner}`)).body.admin).toBe(true);
    const self = await t.admin('DELETE', `/grown-ups/${t.ids.owner}`);
    expect([self.status, self.body.error]).toEqual([409, 'admin_account']);
  });
});
