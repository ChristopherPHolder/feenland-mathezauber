import { describe, expect, it } from 'vite-plus/test';
import {
  buildUsageReport,
  datesBetween,
  startOfDay,
  wallClock,
  type UsageSql,
} from './usage-report';

const hour = (iso: string) => Date.parse(iso) / 1000;

/** Answers each of the report's queries by what it asks for. */
function fakeSql(
  answers: Record<string, Record<string, unknown>[]>,
  seen: string[] = [],
): UsageSql {
  return (query) => {
    seen.push(query);
    const key = query.includes('AS visitor_hour')
      ? 'visitors'
      : query.includes('AS hour')
        ? 'events'
        : query.includes("blob1 = 'page'")
          ? 'pages'
          : query.includes('AS device, blob10')
            ? 'visits'
            : query.includes('AS level')
              ? 'levels'
              : query.includes("blob1 = 'error'")
                ? 'errors'
                : query.includes('render_2d')
                  ? 'fallbacks'
                  : query.includes("'setting'")
                    ? 'settings'
                    : query.includes('AS first')
                      ? 'versions'
                      : query.includes('level_open')
                        ? 'livePlaying'
                        : 'live';
    return Promise.resolve(answers[key] ?? []);
  };
}

describe('Calendar days in Vienna', () => {
  it('starts each day at local midnight, across the summer-time change', () => {
    expect(new Date(startOfDay('2026-12-20')).toISOString()).toBe('2026-12-19T23:00:00.000Z');
    expect(new Date(startOfDay('2026-03-29')).toISOString()).toBe('2026-03-28T23:00:00.000Z');
    expect(new Date(startOfDay('2026-03-30')).toISOString()).toBe('2026-03-29T22:00:00.000Z');
    expect(wallClock(Date.parse('2026-12-19T23:30:00Z'))).toMatchObject({
      date: '2026-12-20',
      weekday: 6,
      hour: 0,
    });
    const days = datesBetween(startOfDay('2026-03-27'), Date.parse('2026-03-31T12:00:00Z'));
    expect(days).toEqual(['2026-03-27', '2026-03-28', '2026-03-29', '2026-03-30', '2026-03-31']);
  });
});

describe('The usage report', () => {
  const now = Date.parse('2026-12-20T11:00:00Z');
  const answers = {
    events: [
      // Saturday 23:00 in Vienna: the visit counts on Saturday, its finish an hour later on Sunday.
      {
        visit: 'a',
        event: 'visit',
        utm_source: 'facebook',
        utm_campaign: 'homeschool_quest',
        hour: hour('2026-12-19T22:00:00Z'),
        count: 1,
        seconds: 0,
      },
      { visit: 'a', event: 'level_open', hour: hour('2026-12-19T22:00:00Z'), count: 1 },
      {
        visit: 'a',
        event: 'level_finish',
        hour: hour('2026-12-19T23:00:00Z'),
        count: 1,
        seconds: 120,
      },
      // Monday 00:00 in Vienna, the period's first hour.
      {
        visit: 'b',
        event: 'visit',
        utm_source: 'facebook',
        utm_campaign: 'homeschool_quest',
        hour: hour('2026-12-13T23:00:00Z'),
        count: 1,
      },
      // Sunday 23:00 the week before: the previous period.
      { visit: 'c', event: 'visit', hour: hour('2026-12-13T22:00:00Z'), count: 1 },
      {
        visit: 'c',
        event: 'level_quit',
        hour: hour('2026-12-13T22:00:00Z'),
        count: 1,
        seconds: 30,
      },
    ],
    pages: [
      { visit: 'a', page: '/', views: 1 },
      { visit: 'a', page: '/games', views: 2 },
      { visit: 'b', page: '/', views: 1 },
    ],
    visits: [
      {
        device: 'tablet',
        country: 'AT',
        browser: 'safari',
        language: 'de',
        referrer: '',
        entry: '/',
        installed: 1,
        count: 1,
      },
      {
        device: 'phone',
        country: 'AT',
        browser: 'chrome',
        language: 'de',
        referrer: 'example.org',
        entry: '/games',
        installed: 0,
        count: 1,
      },
    ],
    levels: [
      { event: 'level_open', game: 'clock-tower', level: 'clock-1', count: 2 },
      {
        event: 'level_finish',
        game: 'clock-tower',
        level: 'clock-1',
        count: 1,
        seconds: 120,
        stars: 3,
      },
      { event: 'level_quit', game: 'clock-tower', level: 'clock-2', count: 1, seconds: 30 },
    ],
    errors: [
      {
        detail: 'TypeError: x',
        page: '/games',
        browser: 'safari',
        app: 'abc1234',
        count: '2',
        last: '2026-12-20 10:00:00',
      },
    ],
    versions: [{ app: 'abc1234', first: '2026-12-18 09:00:00', count: 2 }],
    live: [{ visits: '3' }],
    livePlaying: [{ visits: '1' }],
  };

  it('counts unique visitors on their Vienna day, and not before counting began', async () => {
    const seen: string[] = [];
    const visitors = [
      // 23:00 in Vienna on the 25th, then midnight: the 26th.
      { visitor_hour: hour('2026-12-25T22:00:00Z'), count: '3' },
      { visitor_hour: hour('2026-12-25T23:00:00Z'), count: '2' },
      // The evening before the first whole day.
      { visitor_hour: hour('2026-12-24T21:00:00Z'), count: '9' },
    ];
    const report = await buildUsageReport({
      sql: fakeSql({ visitors }, seen),
      days: 7,
      now: Date.parse('2026-12-27T11:00:00Z'),
    });
    expect(report.daily.map((day) => day.visitors)).toEqual([null, null, null, null, 3, 2, 0]);
    // A visitor row has no visit, so no other number may count it.
    expect(report.totals.visits).toBe(0);
    for (const query of seen.filter((q) => !q.includes('visitor_hour'))) {
      expect(query).toContain("blob1 != 'visitor'");
    }
  });

  it('counts visits and rounds on the right Vienna day and period', async () => {
    const seen: string[] = [];
    const report = await buildUsageReport({ sql: fakeSql(answers, seen), days: 7, now });
    expect(report.from).toBe('2026-12-13T23:00:00.000Z');
    expect(report.totals).toEqual({
      visits: 2,
      playingVisits: 1,
      finished: 1,
      lost: 0,
      quit: 0,
      playMinutes: 2,
    });
    expect(report.previous).toMatchObject({ visits: 1, quit: 1, playMinutes: 0.5 });
    expect(report.daily.map((day) => day.date)).toEqual([
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
    ]);
    expect(report.daily[0]).toMatchObject({ weekday: 0, visits: 1, playingVisits: 0 });
    expect(report.daily[5]).toMatchObject({ weekday: 5, visits: 1, playingVisits: 1, finished: 0 });
    expect(report.daily[6]).toMatchObject({ visits: 0, finished: 1, playMinutes: 2 });
    expect(report.heat[5][23]).toBe(1);
    expect(report.heat[0][0]).toBe(1);
    expect(report.funnel.map((step) => step.visits)).toEqual([2, 1, 1, 1]);
    // The test row from the day the dataset was switched on is never counted.
    expect(seen.every((query) => query.includes("blob7 != 'verify-check'"))).toBe(true);
  });

  it('sums games from their levels and breaks visits down', async () => {
    const report = await buildUsageReport({ sql: fakeSql(answers), days: 7, now });
    expect(report.games).toEqual([
      {
        game: 'clock-tower',
        opened: 2,
        finished: 1,
        lost: 0,
        quit: 1,
        avgSeconds: 120,
        avgStars: 3,
      },
    ]);
    expect(report.levels.map((level) => level.level)).toEqual(['clock-1', 'clock-2']);
    expect(report.installed).toEqual({ app: 1, browser: 1 });
    expect(report.campaigns).toEqual([
      {
        utm_source: 'facebook',
        utm_campaign: 'homeschool_quest',
        visits: 2,
        played: 1,
        finished: 1,
      },
    ]);
    expect(report.referrers).toEqual([
      { value: '(typed or bookmarked)', count: 1 },
      { value: 'example.org', count: 1 },
    ]);
    expect(report.pages).toEqual([
      { page: '/', views: 2, visits: 2 },
      { page: '/games', views: 2, visits: 1 },
    ]);
    expect(report.errors[0]).toMatchObject({ count: 2, last: '2026-12-20T10:00:00Z' });
    expect(report.versions).toEqual([
      { app: 'abc1234', firstSeen: '2026-12-18T09:00:00Z', visits: 2, errors: 2 },
    ]);
    expect(report.live).toEqual({ visits: 3, playing: 1 });
    expect(report.accounts).toBeNull();
  });
});
