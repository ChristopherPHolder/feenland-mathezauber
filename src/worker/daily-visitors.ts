import { row, run, statement, type D1Database } from './accounts/db';
import { newToken, sha256Hex } from './accounts/tokens';
import { wallClock } from './admin/usage-report';

/**
 * Counts each device once a day for the usage statistics, without an id on the device
 * (docs/analytics.md, "Unique visitors").
 *
 * The network address and the browser are hashed with a random key that is new every day. Only
 * the hash is kept, only to answer "seen today already?", and the key and all hashes go when the
 * next day begins. So nobody can be followed from one day to the next, and no hash ever reaches
 * the statistics: they only hear that one more visitor came.
 */

/** An IPv4 address, or an IPv6 network (/64): devices change the rest of it on their own. */
export function networkOf(ip: string): string {
  if (!ip.includes(':')) return ip;
  const [head, tail] = ip.toLowerCase().split('::');
  const start = head ? head.split(':') : [];
  const end = tail ? tail.split(':') : [];
  const zeros = tail === undefined ? 0 : Math.max(0, 8 - start.length - end.length);
  return [...start, ...Array.from({ length: zeros }, () => '0'), ...end]
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ''))
    .join(':');
}

/** The day's key; null when a later day has begun, so that a day that is over stays forgotten. */
async function keyOf(db: D1Database, day: string): Promise<string | null> {
  const read = () => row<{ key: string }>(db, 'SELECT key FROM visitor_key WHERE day = ?', day);
  const known = await read();
  if (known) return known.key;
  await db.batch([
    // Two first visitors at once: the primary key decides whose key it is.
    statement(
      db,
      `INSERT INTO visitor_key (day, key) SELECT ?1, ?2
       WHERE NOT EXISTS (SELECT 1 FROM visitor_key WHERE day > ?1) ON CONFLICT DO NOTHING`,
      day,
      newToken(),
    ),
    statement(db, 'DELETE FROM visitor_key WHERE day < ?', day),
    statement(db, 'DELETE FROM visitor_seen WHERE day < ?', day),
  ]);
  return (await read())?.key ?? null;
}

/** Whether this request is the first today from its device. */
export async function firstToday(
  db: D1Database,
  request: Request,
  now: number = Date.now(),
): Promise<boolean> {
  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip) return false;
  const day = wallClock(now).date;
  const key = await keyOf(db, day);
  if (key === null) return false;
  const agent = request.headers.get('User-Agent') ?? '';
  const hash = await sha256Hex(`${key}\n${networkOf(ip)}\n${agent}`);
  // Only while the day's key is there: at midnight the clean-up may have come in between.
  const added = await run(
    db,
    `INSERT INTO visitor_seen (day, hash) SELECT ?1, ?2
     WHERE EXISTS (SELECT 1 FROM visitor_key WHERE day = ?1) ON CONFLICT DO NOTHING`,
    day,
    hash,
  );
  return added > 0;
}
