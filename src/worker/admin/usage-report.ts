import { campaignTags, type CampaignTags } from '../../app/core/analytics/usage-events';
import {
  type CampaignStats,
  EMPTY_TOTALS,
  USAGE_TIME_ZONE,
  type UsageAccounts,
  type UsageCount,
  type UsageDay,
  type UsageGame,
  type UsageLevel,
  type UsageReport,
  type UsageTotals,
  VISITORS_SINCE,
} from '../../app/core/analytics/usage-report';

/**
 * Builds the private dashboard's report (issue #591) from Workers Analytics Engine. The queries
 * live here, and only here, so the dashboard and `vp run stats` always agree.
 *
 * Analytics Engine SQL is a small ClickHouse dialect without string concatenation or time zones,
 * so the queries group by visit and hour and the days are counted here in {@link USAGE_TIME_ZONE}.
 * Counts are weighted by `_sample_interval`, because Cloudflare samples at high volume.
 */

export const USAGE_DATASET = 'fun_math_usage';

/** The Cloudflare account that holds the dataset. */
export const CLOUDFLARE_ACCOUNT_ID = '4c26d155727fa4cf673af44bbb2bab16';

/** Where Analytics Engine SQL queries are sent, with a token that may read account analytics. */
export const ANALYTICS_SQL_URL = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/analytics_engine/sql`;

/** Runs one Analytics Engine SQL query; rows come back as objects. */
export type UsageSql = (query: string) => Promise<readonly Record<string, unknown>[]>;

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const LEVEL_EVENTS = ['level_open', 'level_finish', 'level_lost', 'level_quit'] as const;
const ROUND_ENDS = new Set(['level_finish', 'level_lost', 'level_quit']);
/**
 * The Worker's own row for a device's first request of the day (../daily-visitors.ts). It isn't
 * in the app's list of events, so no batch can claim one, and it carries no visit id.
 */
export const VISITOR_ROW = 'visitor';
/** The one test row written when the dataset was switched on (12 Dec 2026). */
const TEST_APP = 'verify-check';
const ROW_LIMIT = 50_000;

const zoned = new Intl.DateTimeFormat('en-GB', {
  timeZone: USAGE_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** The wall clock in the report's time zone at `ms`. */
export function wallClock(ms: number) {
  const part = (type: string) =>
    Number(zoned.formatToParts(ms).find((p) => p.type === type)?.value ?? 0);
  const year = part('year');
  const month = part('month');
  const day = part('day');
  const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  // Weekday from the calendar date itself, so it never depends on the host's zone.
  const weekday = (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7;
  const asUtc = Date.UTC(year, month - 1, day, part('hour'), part('minute'), part('second'));
  return { date, weekday, hour: part('hour'), offset: asUtc - Math.floor(ms / 1000) * 1000 };
}

/** The UTC time at which `date` (YYYY-MM-DD) starts in the report's time zone. */
export function startOfDay(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  const midnightAsUtc = Date.UTC(year, month - 1, day);
  // The offset at midnight can differ from the one a few hours later (summer time changes at
  // 02:00 or 03:00), so measure it at the guess and once more.
  let guess = midnightAsUtc - wallClock(midnightAsUtc).offset;
  guess = midnightAsUtc - wallClock(guess).offset;
  return guess;
}

/** The period's first moment: midnight, `days - 1` days before today. */
export function periodStart(days: number, now: number): number {
  const today = wallClock(now).date;
  const [year, month, day] = today.split('-').map(Number);
  const first = new Date(Date.UTC(year, month - 1, day - (days - 1)));
  return startOfDay(first.toISOString().slice(0, 10));
}

/** Every calendar date from `from` up to and including the day of `to`. */
export function datesBetween(from: number, to: number): string[] {
  const dates: string[] = [];
  const last = wallClock(to).date;
  // Noon steps never skip or repeat a date across summer-time changes.
  for (let at = from + 12 * HOUR; ; at += DAY) {
    const { date } = wallClock(at);
    dates.push(date);
    if (date >= last || dates.length > 400) break;
  }
  return dates;
}

const num = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};
const str = (value: unknown) => (typeof value === 'string' ? value : '');
/** Analytics Engine's `2026-12-20 10:57:39` (UTC) as ISO. */
const iso = (value: unknown) => {
  const text = str(value);
  return text ? `${text.replace(' ', 'T')}Z` : '';
};
const sec = (ms: number) => Math.floor(ms / 1000);
const round1 = (value: number) => Math.round(value * 10) / 10;

function counted(map: Map<string, number>, limit = 12): UsageCount[] {
  return [...map]
    .map(([value, count]) => ({ value, count: Math.round(count) }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))
    .slice(0, limit);
}

function add(map: Map<string, number>, key: string, amount: number) {
  map.set(key, (map.get(key) ?? 0) + amount);
}

/** The queries, each scoped to the period and without the test row. */
function queries(from: number, previousFrom: number, now: number) {
  const all = `FROM ${USAGE_DATASET} WHERE blob7 != '${TEST_APP}'`;
  const base = `${all} AND blob1 != '${VISITOR_ROW}'`;
  const current = `${base} AND timestamp >= toDateTime(${sec(from)})`;
  const both = `${base} AND timestamp >= toDateTime(${sec(previousFrom)})`;
  const levelList = LEVEL_EVENTS.map((event) => `'${event}'`).join(', ');
  return {
    events: `SELECT blob6 AS visit, blob1 AS event, toUnixTimestamp(toStartOfHour(timestamp)) AS hour,
        blob13 AS utm_source, blob14 AS utm_medium, blob15 AS utm_campaign,
        blob16 AS utm_content, blob17 AS utm_term,
        SUM(_sample_interval) AS count, SUM(double1 * _sample_interval) AS seconds
      ${both} AND blob1 IN ('visit', ${levelList})
      GROUP BY visit, event, hour, utm_source, utm_medium, utm_campaign, utm_content, utm_term LIMIT ${ROW_LIMIT}`,
    visitors: `SELECT toUnixTimestamp(toStartOfHour(timestamp)) AS visitor_hour,
        SUM(_sample_interval) AS count
      ${all} AND timestamp >= toDateTime(${sec(from)}) AND blob1 = '${VISITOR_ROW}'
      GROUP BY visitor_hour LIMIT ${ROW_LIMIT}`,
    pages: `SELECT blob6 AS visit, blob2 AS page, SUM(_sample_interval) AS views
      ${current} AND blob1 = 'page' GROUP BY visit, page LIMIT ${ROW_LIMIT}`,
    visits: `SELECT blob9 AS device, blob10 AS country, blob11 AS browser, blob8 AS language,
        blob5 AS referrer, blob2 AS entry, double3 AS installed, SUM(_sample_interval) AS count
      ${current} AND blob1 = 'visit'
      GROUP BY device, country, browser, language, referrer, entry, installed LIMIT ${ROW_LIMIT}`,
    levels: `SELECT blob1 AS event, blob3 AS game, blob4 AS level, SUM(_sample_interval) AS count,
        SUM(double1 * _sample_interval) AS seconds, SUM(double2 * _sample_interval) AS stars
      ${current} AND blob1 IN (${levelList}) GROUP BY event, game, level LIMIT ${ROW_LIMIT}`,
    errors: `SELECT blob5 AS detail, blob2 AS page, blob11 AS browser, blob7 AS app,
        SUM(_sample_interval) AS count, max(timestamp) AS last
      ${current} AND blob1 = 'error' GROUP BY detail, page, browser, app
      ORDER BY count DESC LIMIT 30`,
    fallbacks: `SELECT blob5 AS why, blob9 AS device, blob11 AS browser, SUM(_sample_interval) AS count
      ${current} AND blob1 = 'render_2d' GROUP BY why, device, browser ORDER BY count DESC LIMIT 20`,
    settings: `SELECT blob5 AS value, SUM(_sample_interval) AS count
      ${current} AND blob1 = 'setting' GROUP BY value ORDER BY count DESC LIMIT 20`,
    versions: `SELECT blob7 AS app, min(timestamp) AS first, SUM(_sample_interval) AS count
      ${current} AND blob1 = 'visit' GROUP BY app ORDER BY first DESC LIMIT 12`,
    live: `SELECT count(DISTINCT blob6) AS visits
      ${base} AND timestamp >= toDateTime(${sec(now - 30 * 60_000)})`,
    livePlaying: `SELECT count(DISTINCT blob6) AS visits
      ${base} AND timestamp >= toDateTime(${sec(now - 30 * 60_000)}) AND blob1 IN (${levelList})`,
  };
}

interface VisitSummary {
  tags?: CampaignTags;
  /** The hour its `visit` event came, else its first event's. */
  hour: number;
  visited: number;
  played: boolean;
  finishedOne: boolean;
}

export async function buildUsageReport(options: {
  readonly sql: UsageSql;
  readonly days: number;
  readonly now: number;
  /** The accounts' counts for the period, when the database is bound. */
  readonly accounts?: (from: number, dates: readonly string[]) => Promise<UsageAccounts | null>;
}): Promise<UsageReport> {
  const { sql, days, now } = options;
  const from = periodStart(days, now);
  const previousFrom = from - days * DAY;
  const q = queries(from, previousFrom, now);
  const [
    events,
    visitors,
    pages,
    visits,
    levels,
    errors,
    fallbacks,
    settings,
    versions,
    live,
    livePlaying,
    accounts,
  ] = await Promise.all([
    sql(q.events),
    sql(q.visitors),
    sql(q.pages),
    sql(q.visits),
    sql(q.levels),
    sql(q.errors),
    sql(q.fallbacks),
    sql(q.settings),
    sql(q.versions),
    sql(q.live),
    sql(q.livePlaying),
    options.accounts?.(from, datesBetween(from, now)) ?? Promise.resolve(null),
  ]);

  // Visits and rounds, per period and per day.
  const dates = datesBetween(from, now);
  const dayIndex = new Map(dates.map((date, i) => [date, i]));
  const daily = dates.map((date): UsageDay => ({
    date,
    weekday: wallClock(startOfDay(date)).weekday,
    ...EMPTY_TOTALS,
    visitors: date < VISITORS_SINCE ? null : 0,
  }));
  const mutableDaily = daily as { -readonly [K in keyof UsageDay]: UsageDay[K] }[];
  const totals = { current: { ...EMPTY_TOTALS }, previous: { ...EMPTY_TOTALS } };
  const heat = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => 0));
  const byVisit = new Map<string, VisitSummary>();

  for (const row of events) {
    const visit = str(row['visit']);
    const event = str(row['event']);
    const hour = num(row['hour']) * 1000;
    const count = num(row['count']);
    const summary = byVisit.get(visit) ?? { hour, visited: 0, played: false, finishedOne: false };
    if (event === 'visit') {
      summary.hour = summary.visited ? Math.min(summary.hour, hour) : hour;
      summary.visited += count;
      summary.tags = campaignTags((field) => row[field]);
    } else if (!summary.visited) summary.hour = Math.min(summary.hour, hour);
    if (event === 'level_open') summary.played = true;
    if (event === 'level_finish') summary.finishedOne = true;
    byVisit.set(visit, summary);

    if (!ROUND_ENDS.has(event)) continue;
    const period = hour >= from ? totals.current : totals.previous;
    const key = event === 'level_finish' ? 'finished' : event === 'level_lost' ? 'lost' : 'quit';
    period[key] += count;
    period.playMinutes += num(row['seconds']) / 60;
    const day = hour >= from ? dayIndex.get(wallClock(hour).date) : undefined;
    if (day !== undefined) {
      mutableDaily[day][key] += count;
      mutableDaily[day].playMinutes += num(row['seconds']) / 60;
    }
  }

  for (const row of visitors) {
    const day = dayIndex.get(wallClock(num(row['visitor_hour']) * 1000).date);
    const counted = day === undefined ? undefined : mutableDaily[day];
    if (counted && counted.visitors !== null) counted.visitors += num(row['count']);
  }

  const pagesPerVisit = new Map<string, number>();
  const pageTotals = new Map<string, { views: number; visits: number }>();
  for (const row of pages) {
    const visit = str(row['visit']);
    pagesPerVisit.set(visit, (pagesPerVisit.get(visit) ?? 0) + 1);
    const page = str(row['page']) || '/';
    const entry = pageTotals.get(page) ?? { views: 0, visits: 0 };
    entry.views += num(row['views']);
    entry.visits += 1;
    pageTotals.set(page, entry);
  }

  const campaigns = new Map<string, CampaignStats>();
  const funnel = { opened: 0, explored: 0, played: 0, finished: 0 };
  for (const [visit, summary] of byVisit) {
    const current = summary.hour >= from;
    const period = current ? totals.current : totals.previous;
    // A visit seen only through later events (its tab opened before the period) counts once.
    const weight = summary.visited || 1;
    period.visits += weight;
    if (summary.played) period.playingVisits += 1;
    if (!current) continue;
    if (summary.tags && Object.keys(summary.tags).length) {
      const key = JSON.stringify(summary.tags);
      const stats = campaigns.get(key) ?? { ...summary.tags, visits: 0, played: 0, finished: 0 };
      stats.visits += weight;
      if (summary.played) stats.played++;
      if (summary.finishedOne) stats.finished++;
      campaigns.set(key, stats);
    }
    const { date, weekday, hour } = wallClock(summary.hour);
    const day = dayIndex.get(date);
    if (day !== undefined) {
      mutableDaily[day].visits += weight;
      if (summary.played) mutableDaily[day].playingVisits += 1;
    }
    heat[weekday][hour] += weight;
    funnel.opened += 1;
    if ((pagesPerVisit.get(visit) ?? 0) >= 2 || summary.played) funnel.explored += 1;
    if (summary.played) funnel.played += 1;
    if (summary.finishedOne) funnel.finished += 1;
  }

  // Who and how.
  const breakdown = {
    devices: new Map<string, number>(),
    browsers: new Map<string, number>(),
    languages: new Map<string, number>(),
    countries: new Map<string, number>(),
    referrers: new Map<string, number>(),
    entryPages: new Map<string, number>(),
  };
  const installed = { app: 0, browser: 0 };
  for (const row of visits) {
    const count = num(row['count']);
    add(breakdown.devices, str(row['device']) || 'unknown', count);
    add(breakdown.browsers, str(row['browser']) || 'other', count);
    add(breakdown.languages, str(row['language']) || 'unknown', count);
    add(breakdown.countries, str(row['country']) || 'unknown', count);
    add(breakdown.referrers, str(row['referrer']) || '(typed or bookmarked)', count);
    add(breakdown.entryPages, str(row['entry']) || '/', count);
    if (num(row['installed']) > 0) installed.app += count;
    else installed.browser += count;
  }

  // Games and levels.
  const levelMap = new Map<string, LevelTally>();
  for (const row of levels) {
    const level = str(row['level']);
    const tally = levelMap.get(level) ?? newTally(str(row['game']));
    if (!tally.game) tally.game = str(row['game']);
    const count = num(row['count']);
    switch (str(row['event'])) {
      case 'level_open':
        tally.opened += count;
        break;
      case 'level_finish':
        tally.finished += count;
        tally.seconds += num(row['seconds']);
        tally.stars += num(row['stars']);
        break;
      case 'level_lost':
        tally.lost += count;
        break;
      case 'level_quit':
        tally.quit += count;
        break;
    }
    levelMap.set(level, tally);
  }
  const gameMap = new Map<string, LevelTally>();
  for (const tally of levelMap.values()) {
    const game = gameMap.get(tally.game) ?? newTally(tally.game);
    game.opened += tally.opened;
    game.finished += tally.finished;
    game.lost += tally.lost;
    game.quit += tally.quit;
    game.seconds += tally.seconds;
    game.stars += tally.stars;
    gameMap.set(tally.game, game);
  }
  const byOpens = (a: UsageGame, b: UsageGame) =>
    b.opened - a.opened || b.finished - a.finished || a.game.localeCompare(b.game);

  const errorCounts = new Map<string, number>();
  const errorRows = errors.map((row) => {
    const app = str(row['app']);
    add(errorCounts, app, num(row['count']));
    return {
      detail: str(row['detail']),
      page: str(row['page']),
      browser: str(row['browser']),
      app,
      count: Math.round(num(row['count'])),
      last: iso(row['last']),
    };
  });

  const finish = (t: UsageTotals): UsageTotals => ({
    visits: Math.round(t.visits),
    playingVisits: Math.round(t.playingVisits),
    finished: Math.round(t.finished),
    lost: Math.round(t.lost),
    quit: Math.round(t.quit),
    playMinutes: round1(t.playMinutes),
  });

  return {
    days,
    timeZone: USAGE_TIME_ZONE,
    from: new Date(from).toISOString(),
    to: new Date(now).toISOString(),
    totals: finish(totals.current),
    previous: finish(totals.previous),
    daily: daily.map((day) => ({
      ...day,
      ...finish(day),
      visitors: day.visitors === null ? null : Math.round(day.visitors),
    })),
    heat,
    funnel: [
      { step: 'opened', visits: funnel.opened },
      { step: 'explored', visits: funnel.explored },
      { step: 'played', visits: funnel.played },
      { step: 'finished', visits: funnel.finished },
    ],
    games: [...gameMap.values()].map(toGame).sort(byOpens),
    levels: [...levelMap]
      .map(([level, tally]): UsageLevel => ({ level, ...toGame(tally) }))
      .sort(byOpens)
      .slice(0, 60),
    devices: counted(breakdown.devices),
    browsers: counted(breakdown.browsers),
    languages: counted(breakdown.languages),
    countries: counted(breakdown.countries),
    campaigns: [...campaigns.values()].sort((a, b) => b.visits - a.visits),
    referrers: counted(breakdown.referrers),
    installed: { app: Math.round(installed.app), browser: Math.round(installed.browser) },
    entryPages: counted(breakdown.entryPages, 10),
    pages: [...pageTotals]
      .map(([page, entry]) => ({ page, views: Math.round(entry.views), visits: entry.visits }))
      .sort((a, b) => b.views - a.views || a.page.localeCompare(b.page))
      .slice(0, 15),
    settings: settings.map((row) => ({ value: str(row['value']), count: num(row['count']) })),
    errors: errorRows,
    fallbacks: fallbacks.map((row) => ({
      why: str(row['why']),
      device: str(row['device']),
      browser: str(row['browser']),
      count: Math.round(num(row['count'])),
    })),
    versions: versions.map((row) => ({
      app: str(row['app']),
      firstSeen: iso(row['first']),
      visits: Math.round(num(row['count'])),
      errors: Math.round(errorCounts.get(str(row['app'])) ?? 0),
    })),
    live: { visits: num(live[0]?.['visits']), playing: num(livePlaying[0]?.['visits']) },
    accounts,
  };
}

interface LevelTally {
  game: string;
  opened: number;
  finished: number;
  lost: number;
  quit: number;
  seconds: number;
  stars: number;
}

function newTally(game: string): LevelTally {
  return { game, opened: 0, finished: 0, lost: 0, quit: 0, seconds: 0, stars: 0 };
}

function toGame(tally: LevelTally): UsageGame {
  return {
    game: tally.game,
    opened: Math.round(tally.opened),
    finished: Math.round(tally.finished),
    lost: Math.round(tally.lost),
    quit: Math.round(tally.quit),
    avgSeconds: tally.finished ? round1(tally.seconds / tally.finished) : null,
    avgStars: tally.finished ? round1(tally.stars / tally.finished) : null,
  };
}

/** `Mon 14 Dec`, for the CLI. */
export function shortDate(date: string, weekday: number): string {
  const [, month, day] = date.split('-').map(Number);
  const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  return `${WEEKDAYS[weekday]} ${day} ${months[month - 1]}`;
}
