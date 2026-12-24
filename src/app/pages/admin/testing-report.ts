import { EMPTY_TOTALS, type UsageDay, type UsageReport } from '../../core/analytics/usage-report';

/** Seven days from Monday 14 to Sunday 20 December 2026, busier at the weekend. */
const VISITS = [5, 4, 6, 5, 6, 30, 20];

function day(index: number): UsageDay {
  const visits = VISITS[index];
  return {
    date: `2026-12-${String(14 + index).padStart(2, '0')}`,
    weekday: index,
    // Counting began in the middle of the week.
    visitors: index < 2 ? null : Math.round(visits * 0.7),
    visits,
    playingVisits: Math.round(visits / 2),
    finished: Math.round(visits / 3),
    lost: 1,
    quit: 1,
    playMinutes: visits * 2,
  };
}

/** A week of made-up usage for the dashboard specs; pass fields to change it. */
export function sampleReport(change: Partial<UsageReport> = {}): UsageReport {
  const daily = VISITS.map((_, index) => day(index));
  const heat = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => 0));
  heat[5][17] = 9;
  heat[6][10] = 4;
  return {
    days: 7,
    timeZone: 'Europe/Vienna',
    from: '2026-12-13T23:00:00.000Z',
    to: '2026-12-20T12:30:00.000Z',
    totals: {
      visits: 76,
      playingVisits: 40,
      finished: 25,
      lost: 7,
      quit: 7,
      playMinutes: 152,
    },
    previous: { ...EMPTY_TOTALS, visits: 50, playingVisits: 20, finished: 10, playMinutes: 60 },
    daily,
    heat,
    funnel: [
      { step: 'opened', visits: 76 },
      { step: 'explored', visits: 55 },
      { step: 'played', visits: 40 },
      { step: 'finished', visits: 22 },
    ],
    games: [
      {
        game: 'clock-tower',
        opened: 19,
        finished: 6,
        lost: 1,
        quit: 2,
        avgSeconds: 153,
        avgStars: 2.5,
      },
      { game: 'bakery', opened: 9, finished: 1, lost: 0, quit: 6, avgSeconds: 70, avgStars: 3 },
    ],
    levels: [],
    devices: [
      { value: 'phone', count: 40 },
      { value: 'desktop', count: 36 },
    ],
    browsers: [{ value: 'safari', count: 76 }],
    languages: [{ value: 'de', count: 76 }],
    countries: [{ value: 'AT', count: 76 }],
    campaigns: [
      {
        utm_source: 'facebook',
        utm_medium: 'social',
        utm_campaign: 'homeschool_quest',
        utm_content: 'gameplay_video',
        visits: 12,
        played: 7,
        finished: 4,
      },
    ],
    referrers: [{ value: '(typed or bookmarked)', count: 76 }],
    installed: { app: 6, browser: 70 },
    entryPages: [{ value: '/start', count: 50 }],
    pages: [{ page: '/games', views: 60, visits: 40 }],
    settings: [],
    errors: [],
    fallbacks: [],
    versions: [{ app: 'abcdef1234', firstSeen: '2026-12-19T10:00:00.000Z', visits: 76, errors: 0 }],
    live: { visits: 2, playing: 1 },
    accounts: {
      grownUps: 4,
      newGrownUps: 1,
      kids: 3,
      newKids: 0,
      groups: 1,
      newGroups: 0,
      syncedRounds: 12,
      syncedPlayers: 2,
      playersDaily: [0, 1, 0, 2, 1, 2, 1],
      signUpsDaily: [0, 0, 0, 0, 0, 1, 0],
    },
    ...change,
  };
}
