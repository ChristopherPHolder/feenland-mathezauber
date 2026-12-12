// Prints the anonymous usage statistics (docs/analytics.md) from Workers Analytics Engine.
//
//   CLOUDFLARE_ANALYTICS_TOKEN=… vp run stats            last 7 days
//   CLOUDFLARE_ANALYTICS_TOKEN=… node scripts/usage-stats.mjs --days 30
//
// The token needs one permission: Account → Account Analytics → Read.

const ACCOUNT = '4c26d155727fa4cf673af44bbb2bab16';
const DATASET = 'fun_math_usage';
const token = process.env.CLOUDFLARE_ANALYTICS_TOKEN;
const daysArg = process.argv.indexOf('--days');
const days = Math.max(1, Math.min(90, Number(process.argv[daysArg + 1]) || 7));

if (!token) {
  console.error(
    'Set CLOUDFLARE_ANALYTICS_TOKEN to a Cloudflare API token with "Account Analytics: Read".\n' +
      'Create one at https://dash.cloudflare.com/profile/api-tokens (Custom token).',
  );
  process.exit(1);
}

/** Runs one query; rows come back as objects. Counts are weighted by Cloudflare's sampling. */
async function sql(query) {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/analytics_engine/sql`,
    { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: query },
  );
  const text = await response.text();
  if (!response.ok) throw new Error(`${response.status}: ${text.slice(0, 300)}`);
  return JSON.parse(text).data ?? [];
}

const since = `timestamp > NOW() - INTERVAL '${days}' DAY`;
const n = (value) => Math.round(Number(value) || 0);
const avg = (value) => (Number.isFinite(Number(value)) ? Number(value).toFixed(1) : '–');
const pct = (part, whole) => (whole ? `${Math.round((100 * part) / whole)}%` : '–');

function table(title, rows) {
  console.log(`\n${title}`);
  if (!rows.length) {
    console.log('  (nothing yet)');
    return;
  }
  const columns = Object.keys(rows[0]);
  const widths = columns.map((column) =>
    Math.max(column.length, ...rows.map((row) => String(row[column]).length)),
  );
  const line = (cells) => '  ' + cells.map((cell, i) => String(cell).padEnd(widths[i])).join('  ');
  console.log(line(columns));
  for (const row of rows) console.log(line(columns.map((column) => row[column])));
}

/** Rows of `event, key, count, seconds, stars` turned into one row per key. */
function outcomes(rows) {
  const byKey = new Map();
  for (const row of rows) {
    const entry = byKey.get(row.key) ?? {
      opens: 0,
      finished: 0,
      lost: 0,
      quit: 0,
      secs: 0,
      stars: 0,
    };
    const count = n(row.count);
    if (row.event === 'level_open') entry.opens += count;
    if (row.event === 'level_finish') {
      entry.finished += count;
      entry.secs = row.seconds;
      entry.stars = row.stars;
    }
    if (row.event === 'level_lost') entry.lost += count;
    if (row.event === 'level_quit') entry.quit += count;
    byKey.set(row.key, entry);
  }
  return [...byKey.entries()]
    .map(([key, entry]) => ({
      key,
      opened: entry.opens,
      finished: entry.finished,
      lost: entry.lost,
      quit: entry.quit,
      'quit rate': pct(entry.quit, entry.finished + entry.lost + entry.quit),
      'avg secs to finish': avg(entry.secs),
      'avg stars': avg(entry.stars),
    }))
    .sort((a, b) => b.opened - a.opened);
}

const levelQuery = (column) => `
  SELECT blob1 AS event, ${column} AS key, SUM(_sample_interval) AS count,
    SUM(double1 * _sample_interval) / SUM(_sample_interval) AS seconds,
    SUM(double2 * _sample_interval) / SUM(_sample_interval) AS stars
  FROM ${DATASET}
  WHERE ${since} AND blob1 IN ('level_open', 'level_finish', 'level_lost', 'level_quit')
  GROUP BY event, key`;

const top = (event, column, limit = 15) => `
  SELECT ${column} AS value, SUM(_sample_interval) AS count FROM ${DATASET}
  WHERE ${since} AND blob1 = '${event}'
  GROUP BY value ORDER BY count DESC LIMIT ${limit}`;

/** Like top(), for several columns: Analytics Engine SQL has no concat(), so they are joined here. */
const topJoined = async (event, columns, separator, limit = 15) => {
  const rows = await sql(`
    SELECT ${columns.map((column, i) => `${column} AS c${i}`).join(', ')}, SUM(_sample_interval) AS count
    FROM ${DATASET}
    WHERE ${since} AND blob1 = '${event}'
    GROUP BY ${columns.map((_, i) => `c${i}`).join(', ')} ORDER BY count DESC LIMIT ${limit}`);
  return rows.map((row) => ({
    value: columns.map((_, i) => row[`c${i}`]).join(separator),
    count: row.count,
  }));
};

const [
  perDay,
  devices,
  countries,
  languages,
  games,
  levels,
  pages,
  settings,
  errors,
  render2d,
  referrers,
] = await Promise.all([
  sql(`SELECT toDate(timestamp) AS day, SUM(_sample_interval) AS visits FROM ${DATASET}
         WHERE ${since} AND blob1 = 'visit' GROUP BY day ORDER BY day`),
  sql(top('visit', 'blob9')),
  sql(top('visit', 'blob10')),
  sql(top('visit', 'blob8')),
  sql(levelQuery('blob3')),
  sql(levelQuery('blob4')),
  sql(top('page', 'blob2', 20)),
  sql(top('setting', 'blob5')),
  topJoined('error', ['blob5', 'blob2', 'blob11'], '  ·  '),
  topJoined('render_2d', ['blob5', 'blob9', 'blob11'], '  ·  '),
  sql(top('visit', 'blob5')),
]);

console.log(`Feenland Mathezauber, anonymous usage, last ${days} days (UTC)`);
table(
  'Visits per day',
  perDay.map((row) => ({ day: row.day, visits: n(row.visits) })),
);
const counted = (rows, name) =>
  rows.map((row) => ({ [name]: row.value || '(none)', visits: n(row.count) }));
table('Devices', counted(devices, 'device'));
table('Countries', counted(countries, 'country'));
table('Languages', counted(languages, 'language'));
table('Came from', counted(referrers, 'site'));
table(
  'Games',
  outcomes(games).map(({ key, ...rest }) => ({ game: key, ...rest })),
);
const levelRows = outcomes(levels).map(({ key, ...rest }) => ({ level: key, ...rest }));
table('Most played levels', levelRows.slice(0, 25));
table(
  'Hardest levels (most quits and losses, at least 3 rounds)',
  levelRows
    .filter((row) => row.finished + row.lost + row.quit >= 3)
    .sort(
      (a, b) =>
        (b.lost + b.quit) / (b.finished + b.lost + b.quit) -
        (a.lost + a.quit) / (a.finished + a.lost + a.quit),
    )
    .slice(0, 10),
);
table('Pages', counted(pages, 'page'));
table('Settings switched', counted(settings, 'setting'));
table('3D fell back to 2D', counted(render2d, 'why · device · browser'));
table('Errors', counted(errors, 'error · page · browser'));
