/**
 * The anonymous usage events the app sends and the Worker stores (docs/analytics.md).
 *
 * This file is shared by the app and the Worker, so it holds plain TypeScript only. The Worker
 * runs every batch through `parseUsageBatch`, which keeps the fields listed here and drops
 * everything else, so a bug in the app cannot store something this schema does not allow.
 *
 * Nothing here may identify a child or recognise a device again: no names, nothing typed, no
 * saved progress, no ids that outlive the open tab.
 */
export const USAGE_EVENTS = [
  /** The app opened in a tab. `detail`: an external referrer's domain. `count`: 1 when installed. */
  'visit',
  /** A navigation. `page`: the path, made of route and level ids only. */
  'page',
  /** A level's page opened. */
  'level_open',
  /** A round ended with a result. `stars`, `count`: 1 when mastered, `seconds`: active time. */
  'level_finish',
  /** A round was lost (a race or duel). `detail`: lose, nearly or time-up. */
  'level_lost',
  /** The level was left in the middle of a round. `seconds`: active time in that round. */
  'level_quit',
  /** A setting was switched during the visit. `detail`: `music:off`, `language:de`… */
  'setting',
  /** A 3D world could not run, so the 2D scene was shown. `detail`: why. */
  'render_2d',
  /** An uncaught error. `detail`: its name and a trimmed message. */
  'error',
] as const;

export type UsageEventName = (typeof USAGE_EVENTS)[number];

export const USAGE_LOCALES = ['en', 'de', 'es', 'fr'] as const;
export const USAGE_DEVICES = ['phone', 'tablet', 'desktop'] as const;

export const UTM_FIELDS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
] as const;
export type CampaignTags = Partial<Record<(typeof UTM_FIELDS)[number], string>>;

/** Only short campaign labels. Never forward a raw query, click id, URL or email address. */
export function campaignTags(read: (field: keyof CampaignTags) => unknown): CampaignTags {
  const tags: CampaignTags = {};
  for (const field of UTM_FIELDS) {
    const raw = read(field);
    if (typeof raw !== 'string') continue;
    const label = raw.trim().normalize('NFC');
    if (
      /^[\p{L}\p{N}][\p{L}\p{N} _-]{0,63}$/u.test(label) &&
      !/\d{7}|^[a-f0-9-]{24,}$/i.test(label)
    )
      tags[field] = label;
  }
  return tags;
}

export interface UsageEvent extends CampaignTags {
  readonly name: UsageEventName;
  readonly page?: string;
  readonly game?: string;
  readonly level?: string;
  readonly detail?: string;
  readonly seconds?: number;
  readonly stars?: number;
  readonly count?: number;
}

/** What the app posts to `/api/events`: one visit's events, sent in small batches. */
export interface UsageBatch {
  /** A random id that lives in memory for one open tab and is never stored. */
  readonly visit: string;
  readonly app: string;
  readonly locale: (typeof USAGE_LOCALES)[number];
  readonly device: (typeof USAGE_DEVICES)[number];
  readonly events: readonly UsageEvent[];
}

export const USAGE_ENDPOINT = '/api/events';
export const MAX_BATCH_EVENTS = 40;
export const MAX_BATCH_BYTES = 16_384;

const ID = /^[a-z0-9][a-z0-9-]{0,47}$/;
const VISIT = /^[a-z0-9]{8,24}$/;
const APP = /^[a-z0-9.-]{1,24}$/;
/**
 * A page's path without the ids of people in it: `/account/groups/<id>/kids/<id>` counts as
 * `/account/groups/id/kids/id`, and an invite's code goes the same way. The app sends this and
 * the Worker applies it again, so an older open tab can't store an id either.
 */
export function anonymousPage(path: string): string {
  if (!/^\/(account|admin)(\/|$)/.test(path)) return path;
  return path.replace(/\/(groups|kids|grown-ups|invite)\/[^/]+/g, '/$1/id');
}

const PAGE = /^\/[a-z0-9/-]{0,95}$/;
/** Details are short labels or an error message: printable text, no line breaks. */
const DETAIL = /^[\p{L}\p{N} .,:;'"()[\]{}<>=!?_/#@&+*%$-]{1,120}$/u;

function pick<T extends string>(value: unknown, allowed: readonly T[]): T | undefined {
  return allowed.find((item) => item === value);
}

function text(value: unknown, pattern: RegExp): string | undefined {
  return typeof value === 'string' && pattern.test(value) ? value : undefined;
}

function number(value: unknown, max: number, decimals = 0): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  const factor = 10 ** decimals;
  return Math.round(Math.min(Math.max(value, 0), max) * factor) / factor;
}

function parseEvent(value: unknown): UsageEvent | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const event = value as Record<string, unknown>;
  const name = pick(event['name'], USAGE_EVENTS);
  if (!name) return undefined;
  const page = text(event['page'], PAGE);
  return {
    name,
    ...(name === 'visit' ? campaignTags((field) => event[field]) : {}),
    page: page && anonymousPage(page),
    game: text(event['game'], ID),
    level: text(event['level'], ID),
    detail: text(event['detail'], DETAIL),
    seconds: number(event['seconds'], 7_200, 1),
    stars: number(event['stars'], 3),
    count: number(event['count'], 1_000),
  };
}

/**
 * The batch as the Worker may store it, or `null` when it is not a batch at all. Unknown events
 * are dropped, unknown fields are left out and numbers are clamped.
 */
export function parseUsageBatch(value: unknown): UsageBatch | null {
  if (!value || typeof value !== 'object') return null;
  const batch = value as Record<string, unknown>;
  const visit = text(batch['visit'], VISIT);
  const app = text(batch['app'], APP);
  const locale = pick(batch['locale'], USAGE_LOCALES);
  const device = pick(batch['device'], USAGE_DEVICES);
  const events = Array.isArray(batch['events']) ? batch['events'] : null;
  if (!visit || !app || !locale || !device || !events) return null;
  return {
    visit,
    app,
    locale,
    device,
    events: events
      .slice(0, MAX_BATCH_EVENTS)
      .map(parseEvent)
      .filter((event): event is UsageEvent => !!event),
  };
}
