import { describe, expect, it } from 'vite-plus/test';
import { migratedD1 } from './accounts/testing/sqlite-d1';
import { firstToday, networkOf } from './daily-visitors';
import worker, { type AnalyticsDataset } from './index';

const LIVE = 'https://scoluna.com';
const IPAD = 'Mozilla/5.0 (iPad) Version/18 Safari/605.1.15';
const PHONE = 'Mozilla/5.0 (iPhone) Version/18 Mobile Safari/604.1';
const NOON = Date.parse('2026-12-25T11:00:00Z');
const DAY = 24 * 3_600_000;

function events(ip: string | null, agent = IPAD, origin = LIVE) {
  const headers: Record<string, string> = { 'User-Agent': agent };
  if (ip) headers['CF-Connecting-IP'] = ip;
  const body = JSON.stringify({
    visit: 'abc123def456',
    app: 'local',
    locale: 'en',
    device: 'tablet',
    events: [{ name: 'page', page: '/games' }],
  });
  return new Request(`${origin}/api/events`, { method: 'POST', body, headers });
}

const stored = (db: ReturnType<typeof migratedD1>) => ({
  keys: db.sqlite.prepare('SELECT * FROM visitor_key').all() as { day: string; key: string }[],
  seen: db.sqlite.prepare('SELECT * FROM visitor_seen').all() as { day: string; hash: string }[],
});

describe('Unique visitors of a day', () => {
  it('counts a device once a day and again the next', async () => {
    const db = migratedD1();
    expect(await firstToday(db, events('203.0.113.9'), NOON)).toBe(true);
    expect(await firstToday(db, events('203.0.113.9'), NOON + 60_000)).toBe(false);
    expect(await firstToday(db, events('203.0.113.9', PHONE), NOON)).toBe(true);
    expect(await firstToday(db, events('203.0.113.10'), NOON)).toBe(true);
    // 23:59 and 00:01 in Vienna.
    const midnight = Date.parse('2026-12-25T23:00:00Z');
    expect(await firstToday(db, events('203.0.113.9'), midnight - 60_000)).toBe(false);
    expect(await firstToday(db, events('203.0.113.9'), midnight + 60_000)).toBe(true);
  });

  it('keeps no address or browser, and forgets each day when the next begins', async () => {
    const db = migratedD1();
    await firstToday(db, events('203.0.113.9'), NOON);
    const before = stored(db);
    expect(JSON.stringify(before)).not.toMatch(/203\.0\.113|Mozilla|iPad/);

    await firstToday(db, events('203.0.113.9'), NOON + DAY);
    const after = stored(db);
    expect(after.keys.map((row) => row.day)).toEqual(['2026-12-26']);
    expect(after.seen.map((row) => row.day)).toEqual(['2026-12-26']);
    // A new key, so the same device can't be matched with the day before.
    expect(after.keys[0].key).not.toBe(before.keys[0].key);
    expect(after.seen[0].hash).not.toBe(before.seen[0].hash);
  });

  it('counts one visitor when a new day begins with many requests at once', async () => {
    const db = migratedD1();
    const answers = await Promise.all(
      Array.from({ length: 8 }, () => firstToday(db, events('203.0.113.9'), NOON)),
    );
    expect(answers.filter(Boolean)).toHaveLength(1);
    expect(stored(db).keys).toHaveLength(1);
  });

  it('never brings a day back that is over, for a request that began before midnight', async () => {
    const db = migratedD1();
    await firstToday(db, events('203.0.113.9'), NOON + DAY);
    expect(await firstToday(db, events('203.0.113.10'), NOON)).toBe(false);
    expect(stored(db).keys.map((row) => row.day)).toEqual(['2026-12-26']);
    expect(stored(db).seen.map((row) => row.day)).toEqual(['2026-12-26']);
  });

  it('keeps no hash when the day ends between reading its key and counting', async () => {
    const db = migratedD1();
    await firstToday(db, events('203.0.113.9'), NOON);
    const turning = {
      batch: db.batch.bind(db),
      exec: db.exec.bind(db),
      prepare(sql: string) {
        if (sql.startsWith('INSERT INTO visitor_seen')) {
          db.sqlite.exec(`DELETE FROM visitor_key; DELETE FROM visitor_seen;
            INSERT INTO visitor_key (day, key) VALUES ('2026-12-26', 'next')`);
        }
        return db.prepare(sql);
      },
    };
    expect(await firstToday(turning, events('203.0.113.10'), NOON)).toBe(false);
    expect(stored(db).seen).toEqual([]);
  });

  it('takes an IPv6 device for the same one when only its own half changes', () => {
    expect(networkOf('2001:db8:1:2:aaaa:bbbb:cccc:dddd')).toBe('2001:db8:1:2');
    expect(networkOf('2001:0DB8:1:2::1')).toBe('2001:db8:1:2');
    expect(networkOf('2001:db8::1')).toBe('2001:db8:0:0');
    expect(networkOf('203.0.113.9')).toBe('203.0.113.9');
  });

  it('adds one row without the visit, and never for a test run', async () => {
    const rows: Parameters<AnalyticsDataset['writeDataPoint']>[0][] = [];
    const db = migratedD1();
    const env = { USAGE: { writeDataPoint: (row: (typeof rows)[number]) => rows.push(row) } };
    const send = (request: Request) => worker.fetch(request, { ...env, ACCOUNTS: db });
    await send(events('203.0.113.9'));
    await send(events('203.0.113.9'));
    await send(events(null));
    const visitors = rows.filter((row) => row.blobs?.[0] === 'visitor');
    expect(rows).toHaveLength(4);
    expect(visitors).toHaveLength(1);
    expect(visitors[0].blobs?.filter(Boolean)).toEqual(['visitor', 'scoluna.com']);

    await send(events('203.0.113.77', IPAD, 'http://localhost:4200'));
    await send(events('203.0.113.77', 'Mozilla/5.0 HeadlessChrome/131.0'));
    expect(stored(db).seen).toHaveLength(1);
  });

  it('stores the events even when the visitors cannot be counted', async () => {
    const rows: unknown[] = [];
    const broken = migratedD1();
    broken.sqlite.exec('DROP TABLE visitor_key');
    const response = await worker.fetch(events('203.0.113.9'), {
      USAGE: { writeDataPoint: (row) => rows.push(row) },
      ACCOUNTS: broken,
    });
    expect(response.status).toBe(204);
    expect(rows).toHaveLength(1);
  });
});
