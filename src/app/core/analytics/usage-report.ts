import type { CampaignTags } from './usage-events';

export interface CampaignStats extends CampaignTags {
  visits: number;
  played: number;
  finished: number;
}

/**
 * The private usage dashboard's data (issue #591): what `GET /api/admin/usage` answers. The
 * Worker builds it from the anonymous usage events (docs/analytics.md) and the accounts
 * database's counts; the dashboard at `/admin/usage` and `vp run stats` both read it.
 *
 * Almost every number counts visits (one open tab), not people. Only `UsageDay.visitors` counts
 * devices, each once a day; nothing recognises a child who comes back on another day.
 * Days are calendar days in {@link USAGE_TIME_ZONE}.
 */

/** Where the app's players are; days and hours are counted in this time zone. */
export const USAGE_TIME_ZONE = 'Europe/Vienna';

export const USAGE_REPORT_PATH = '/api/admin/usage';

/** `GET` answers {@link AdminAccess}: whether the signed-in grown-up may open the dashboard. */
export const ADMIN_ACCESS_PATH = '/api/admin/access';

export interface AdminAccess {
  readonly admin: boolean;
}

/** The periods the dashboard offers, in days. */
export const USAGE_PERIODS = [7, 30, 90] as const;
export type UsagePeriod = (typeof USAGE_PERIODS)[number];

/** The headline numbers of one period. */
export interface UsageTotals {
  /** Visits: the app opened in a tab. */
  readonly visits: number;
  /** Visits that opened at least one level. */
  readonly playingVisits: number;
  /** Rounds that ended with a finish, a loss, or the child leaving mid-round. */
  readonly finished: number;
  readonly lost: number;
  readonly quit: number;
  /** Active (visible) minutes inside rounds. */
  readonly playMinutes: number;
}

/** The first whole day whose unique visitors were counted. */
export const VISITORS_SINCE = '2026-12-25';

export interface UsageDay extends UsageTotals {
  /** `YYYY-MM-DD` in the report's time zone. */
  readonly date: string;
  /** 0 Monday … 6 Sunday. */
  readonly weekday: number;
  /** Different devices that day, estimated; null before {@link VISITORS_SINCE}. */
  readonly visitors: number | null;
}

export interface UsageGame {
  /** The catalog chapter id (`friends-of-ten` is the castle). */
  readonly game: string;
  readonly opened: number;
  readonly finished: number;
  readonly lost: number;
  readonly quit: number;
  /** Average seconds of a finished round, or null with none. */
  readonly avgSeconds: number | null;
  /** Average stars of a finished round, or null with none. */
  readonly avgStars: number | null;
}

export interface UsageLevel extends UsageGame {
  readonly level: string;
}

/** One value of a breakdown (a device class, a country…) and the visits that had it. */
export interface UsageCount {
  readonly value: string;
  readonly count: number;
}

export interface UsagePage {
  readonly page: string;
  readonly views: number;
  readonly visits: number;
}

export interface UsageError {
  readonly detail: string;
  readonly page: string;
  readonly browser: string;
  readonly app: string;
  readonly count: number;
  /** ISO time of the last one. */
  readonly last: string;
}

export interface UsageFallback {
  readonly why: string;
  readonly device: string;
  readonly browser: string;
  readonly count: number;
}

export interface UsageVersion {
  readonly app: string;
  /** ISO time of the first visit on this version. */
  readonly firstSeen: string;
  readonly visits: number;
  readonly errors: number;
}

export interface UsageFunnelStep {
  readonly step: 'opened' | 'explored' | 'played' | 'finished';
  readonly visits: number;
}

/** Counts from the accounts database; no names, emails or usernames. */
export interface UsageAccounts {
  readonly grownUps: number;
  readonly newGrownUps: number;
  readonly kids: number;
  readonly newKids: number;
  readonly groups: number;
  readonly newGroups: number;
  /** Rounds that signed-in kids' devices synced in the period. */
  readonly syncedRounds: number;
  readonly syncedPlayers: number;
  /** Signed-in players who finished a round, per day of the period: exact, each once a day. */
  readonly playersDaily: readonly number[];
  /** Grown-up sign-ups per day of the period, same order as `UsageReport.daily`. */
  readonly signUpsDaily: readonly number[];
}

export interface UsageReport {
  readonly days: number;
  readonly timeZone: string;
  /** ISO times: the period runs from the start of its first day until `to` (now). */
  readonly from: string;
  readonly to: string;
  readonly totals: UsageTotals;
  /** The same numbers for the period just before, for the comparisons. */
  readonly previous: UsageTotals;
  readonly daily: readonly UsageDay[];
  /** Visits by weekday (0 Monday) and hour: `heat[weekday][hour]`. */
  readonly heat: readonly (readonly number[])[];
  readonly funnel: readonly UsageFunnelStep[];
  readonly games: readonly UsageGame[];
  readonly levels: readonly UsageLevel[];
  readonly devices: readonly UsageCount[];
  readonly browsers: readonly UsageCount[];
  readonly languages: readonly UsageCount[];
  readonly countries: readonly UsageCount[];
  readonly campaigns: readonly CampaignStats[];
  readonly referrers: readonly UsageCount[];
  /** Visits from the installed app (home screen) and from a browser tab. */
  readonly installed: { readonly app: number; readonly browser: number };
  readonly entryPages: readonly UsageCount[];
  readonly pages: readonly UsagePage[];
  readonly settings: readonly UsageCount[];
  readonly errors: readonly UsageError[];
  readonly fallbacks: readonly UsageFallback[];
  readonly versions: readonly UsageVersion[];
  /** Visits in the last 30 minutes, and those of them in a level. */
  readonly live: { readonly visits: number; readonly playing: number };
  /** Null when the accounts database is not bound. */
  readonly accounts: UsageAccounts | null;
}

export const EMPTY_TOTALS: UsageTotals = {
  visits: 0,
  playingVisits: 0,
  finished: 0,
  lost: 0,
  quit: 0,
  playMinutes: 0,
};

/** Rounds that ended in any way. */
export function rounds(totals: Pick<UsageTotals, 'finished' | 'lost' | 'quit'>): number {
  return totals.finished + totals.lost + totals.quit;
}
