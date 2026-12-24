/// <reference types="node" />
// Prints the anonymous usage statistics (docs/analytics.md) in the terminal: the same report the
// private dashboard at /admin/usage shows, built by the same queries in src/worker/admin.
//
//   CLOUDFLARE_ANALYTICS_TOKEN=… vp run stats                last 7 days
//   CLOUDFLARE_ANALYTICS_TOKEN=… vpx scripts/usage-stats.ts --days 30
//
// The token needs one permission: Account → Account Analytics → Read.

import { rounds, type UsageCount, type UsageGame } from '../src/app/core/analytics/usage-report';
import {
  ANALYTICS_SQL_URL,
  buildUsageReport,
  type UsageSql,
} from '../src/worker/admin/usage-report';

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

/** Like the Worker's, but says what Cloudflare answered when a query fails. */
const sql: UsageSql = async (query) => {
  const response = await fetch(ANALYTICS_SQL_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: query,
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${response.status}: ${text.slice(0, 300)}`);
  return (JSON.parse(text) as { data?: Record<string, unknown>[] }).data ?? [];
};

type Row = Record<string, string | number>;

function table(title: string, rows: readonly Row[]) {
  console.log(`\n${title}`);
  if (!rows.length) {
    console.log('  (nothing yet)');
    return;
  }
  const columns = Object.keys(rows[0]);
  const widths = columns.map((column) =>
    Math.max(column.length, ...rows.map((row) => String(row[column]).length)),
  );
  const line = (cells: readonly (string | number)[]) =>
    '  ' + cells.map((cell, i) => String(cell).padEnd(widths[i])).join('  ');
  console.log(line(columns));
  for (const row of rows) console.log(line(columns.map((column) => row[column])));
}

const pct = (part: number, whole: number) => (whole ? `${Math.round((100 * part) / whole)}%` : '–');
const counted = (items: readonly UsageCount[], name: string): Row[] =>
  items.map((item) => ({ [name]: item.value || '(none)', visits: item.count }));
const outcomes = (game: UsageGame): Row => ({
  opened: game.opened,
  finished: game.finished,
  lost: game.lost,
  quit: game.quit,
  'quit rate': pct(game.quit, rounds(game)),
  'avg secs to finish': game.avgSeconds ?? '–',
  'avg stars': game.avgStars ?? '–',
});

const report = await buildUsageReport({ sql, days, now: Date.now() });
const { totals, previous } = report;

console.log(`Scoluna, anonymous usage, last ${days} days (${report.timeZone})`);
table('Totals', [
  {
    '': 'this period',
    visits: totals.visits,
    'played a level': totals.playingVisits,
    finished: totals.finished,
    lost: totals.lost,
    quit: totals.quit,
    'play minutes': totals.playMinutes,
  },
  {
    '': 'period before',
    visits: previous.visits,
    'played a level': previous.playingVisits,
    finished: previous.finished,
    lost: previous.lost,
    quit: previous.quit,
    'play minutes': previous.playMinutes,
  },
]);
table(
  'Visits per day',
  report.daily.map((day) => ({
    day: day.date,
    'unique visitors': day.visitors ?? '–',
    visits: day.visits,
    'played a level': day.playingVisits,
    finished: day.finished,
  })),
);
table(
  'How far visits get',
  report.funnel.map((step) => ({
    step: step.step,
    visits: step.visits,
    share: pct(step.visits, totals.visits),
  })),
);
table('Devices', counted(report.devices, 'device'));
table('Browsers', counted(report.browsers, 'browser'));
table('Countries', counted(report.countries, 'country'));
table('Languages', counted(report.languages, 'language'));
table('Came from', counted(report.referrers, 'site'));
table('First page', counted(report.entryPages, 'page'));
table(
  'Games',
  report.games.map((game) => ({ game: game.game, ...outcomes(game) })),
);
table(
  'Most played levels',
  report.levels.slice(0, 25).map((level) => ({ level: level.level, ...outcomes(level) })),
);
table(
  'Pages',
  report.pages.map((page) => ({ page: page.page, views: page.views, visits: page.visits })),
);
table('Settings switched', counted(report.settings, 'setting'));
table(
  '3D fell back to 2D',
  report.fallbacks.map((item) => ({
    why: item.why,
    device: item.device,
    browser: item.browser,
    count: item.count,
  })),
);
table(
  'Errors',
  report.errors.map((error) => ({
    error: error.detail,
    page: error.page,
    browser: error.browser,
    count: error.count,
    last: error.last,
  })),
);
table(
  'Versions',
  report.versions.map((version) => ({
    app: version.app.slice(0, 7),
    'first seen': version.firstSeen,
    visits: version.visits,
    errors: version.errors,
  })),
);
