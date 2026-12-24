import { describe, expect, it, vi } from 'vite-plus/test';
import { accountsHarness, ORIGIN } from '../accounts/testing/harness';
import worker from '../index';
import { analyticsSql, handleAdminUsage } from './admin-usage';
import type { UsageSql } from './usage-report';

const NOW = Date.UTC(2026, 11, 20, 11, 0, 0);
const emptySql: UsageSql = () => Promise.resolve([]);

async function owner() {
  const h = accountsHarness();
  const cookie = await h.signUp('Christopher', 'owner@example.com');
  const row = await h.db
    .prepare('SELECT id FROM "user" WHERE email = ?')
    .bind('owner@example.com')
    .first<{ id: string }>();
  return { h, cookie, id: row!.id };
}

function ask(cookie?: string, query = '') {
  return new Request(`${ORIGIN}/api/admin/usage${query}`, {
    headers: cookie ? { Cookie: cookie } : {},
  });
}

describe('The private usage report', () => {
  it('answers 404, like any unknown path, to everyone who is not the owner', async () => {
    const { h, cookie, id } = await owner();
    const other = await h.signUp('Anna', 'anna@example.com');
    const env = { ...h.env, ADMIN_USER_IDS: id, CLOUDFLARE_ANALYTICS_TOKEN: 'token' };
    const sql = vi.fn(emptySql);

    for (const request of [ask(), ask(other), ask('better-auth.session_token=forged')]) {
      const response = await handleAdminUsage(request, env, { sql, now: NOW });
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({ error: 'not_found' });
    }
    // Without the secret nobody is the owner, not even the owner.
    const unset = await handleAdminUsage(ask(cookie), { ...h.env }, { sql, now: NOW });
    expect(unset.status).toBe(404);
    // Only reading is allowed.
    const post = new Request(`${ORIGIN}/api/admin/usage`, {
      method: 'POST',
      headers: { Cookie: cookie },
    });
    expect((await handleAdminUsage(post, env, { sql, now: NOW })).status).toBe(404);
    expect(sql).not.toHaveBeenCalled();
  });

  it('gives the owner the report, private and never cached, through the Worker', async () => {
    const { h, cookie, id } = await owner();
    const fetcher = vi.fn<typeof fetch>(() =>
      Promise.resolve(new Response(JSON.stringify({ data: [] }), { status: 200 })),
    );
    vi.stubGlobal('fetch', fetcher);
    try {
      const response = await worker.fetch(ask(cookie, '?days=30'), {
        ...h.env,
        ADMIN_USER_IDS: `someone-else, ${id}`,
        CLOUDFLARE_ANALYTICS_TOKEN: 'secret-token',
      });
      expect(response.status).toBe(200);
      expect(response.headers.get('Cache-Control')).toBe('private, no-store');
      expect(response.headers.get('X-Robots-Tag')).toContain('noindex');
      const report = await response.json();
      expect(report.days).toBe(30);
      expect(report.daily).toHaveLength(30);
      // The token only ever goes to Cloudflare's API, never into the answer.
      expect(JSON.stringify(report)).not.toContain('secret-token');
      const [url, init] = fetcher.mock.calls[0];
      expect(url).toMatch(/^https:\/\/api\.cloudflare\.com\/.+\/analytics_engine\/sql$/);
      expect(init?.headers).toEqual({ Authorization: 'Bearer secret-token' });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('counts accounts without names or emails, and says when the token is missing', async () => {
    const { h, cookie, id } = await owner();
    const env = { ...h.env, ADMIN_USER_IDS: id };
    expect((await handleAdminUsage(ask(cookie), env, { now: NOW })).status).toBe(503);

    const response = await handleAdminUsage(ask(cookie, '?days=12'), env, {
      sql: emptySql,
      now: Date.now(),
    });
    const report = await response.json();
    // Only the offered periods; anything else is a week.
    expect(report.days).toBe(7);
    expect(report.accounts).toMatchObject({ grownUps: 1, newGrownUps: 1, kids: 0 });
    expect(report.accounts.signUpsDaily.reduce((a: number, b: number) => a + b, 0)).toBe(1);
    expect(JSON.stringify(report)).not.toContain('owner@example.com');
    expect(JSON.stringify(report)).not.toContain('Christopher');
  });

  it('counts each signed-in player once per Vienna day', async () => {
    const { h, cookie, id } = await owner();
    const group = await h.call('POST', '/api/groups', {
      cookie,
      body: { kind: 'family', name: 'Us' },
    });
    const { body } = await h.call('POST', `/api/groups/${group.body.id}/kids`, {
      cookie,
      body: { kids: [{ name: 'Mia' }, { name: 'Leo' }] },
    });
    const play = async (kid: string, at: string) =>
      h.db
        .prepare(
          `INSERT INTO play_event (player_id, game, level, started_at, seconds, correct, mistakes, stars)
           VALUES (?, 'bakery', 'bakery-1', ?, 60, 5, 0, 3)`,
        )
        .bind(kid, Date.parse(at))
        .run();
    const [mia, leo] = body.kids as { id: string }[];
    await play(mia.id, '2026-12-19T09:00:00Z');
    await play(mia.id, '2026-12-19T15:00:00Z');
    await play(leo.id, '2026-12-19T15:00:00Z');
    // Past midnight in Vienna.
    await play(mia.id, '2026-12-19T23:30:00Z');

    const response = await handleAdminUsage(
      ask(cookie),
      { ...h.env, ADMIN_USER_IDS: id },
      { sql: emptySql, now: NOW },
    );
    expect((await response.json()).accounts.playersDaily).toEqual([0, 0, 0, 0, 0, 2, 1]);
  });

  it('turns a failing Analytics Engine into a 502', async () => {
    const sql = analyticsSql('token', () => Promise.resolve(new Response('nope', { status: 500 })));
    await expect(sql('SELECT 1')).rejects.toMatchObject({ status: 502 });
    const { h, cookie, id } = await owner();
    const response = await handleAdminUsage(
      ask(cookie),
      { ...h.env, ADMIN_USER_IDS: id },
      {
        sql,
        now: NOW,
      },
    );
    expect(response.status).toBe(502);
  });
});

describe('Asking whether to offer the dashboard', () => {
  const access = (cookie?: string, method = 'GET') =>
    new Request(`${ORIGIN}/api/admin/access`, {
      method,
      headers: cookie ? { Cookie: cookie } : {},
    });

  it('says yes only to the owner, privately, through the Worker', async () => {
    const { h, cookie, id } = await owner();
    const other = await h.signUp('Anna', 'anna@example.com');
    const env = { ...h.env, ADMIN_USER_IDS: id };

    const yes = await worker.fetch(access(cookie), env);
    expect(yes.status).toBe(200);
    expect(yes.headers.get('Cache-Control')).toBe('private, no-store');
    expect(yes.headers.get('X-Robots-Tag')).toContain('noindex');
    expect(await yes.json()).toEqual({ admin: true });

    for (const request of [access(), access(other), access('better-auth.session_token=forged')]) {
      const response = await worker.fetch(request, env);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ admin: false });
    }
    // Without the secret nobody is offered it, and only reading is allowed.
    expect(await (await worker.fetch(access(cookie), h.env)).json()).toEqual({ admin: false });
    expect((await worker.fetch(access(cookie, 'POST'), env)).status).toBe(404);
  });
});
