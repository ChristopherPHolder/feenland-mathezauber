import { findLevel, type World } from '../../core/catalog';
import type { Messages } from '../../core/messages';
import { en } from '../../core/messages/en';

/** The dashboard is English whatever the app speaks. */
const english: Messages = en;

/**
 * Plain-English labels for the usage dashboard (issue #591). The dashboard is the owner's own
 * page, so it speaks English whatever language the app is set to.
 */

const numbers = new Intl.NumberFormat('en-GB');
const regions = (() => {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' });
  } catch {
    return null;
  }
})();

export const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];
const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');

export function count(value: number): string {
  return numbers.format(Math.round(value));
}

export function percent(part: number, whole: number): string {
  return whole > 0 ? `${Math.round((100 * part) / whole)}%` : '–';
}

/** `45 min`, `1 h 42 min`. */
export function minutes(value: number): string {
  const total = Math.round(value);
  if (total < 60) return `${total} min`;
  const rest = total % 60;
  return rest ? `${Math.floor(total / 60)} h ${rest} min` : `${Math.floor(total / 60)} h`;
}

/** `2 min 30 s`, `45 s`. */
export function seconds(value: number | null): string {
  if (value === null) return '–';
  const total = Math.round(value);
  if (total < 60) return `${total} s`;
  const rest = total % 60;
  return rest ? `${Math.floor(total / 60)} min ${rest} s` : `${Math.floor(total / 60)} min`;
}

/** `Sat 19 Dec` from `2026-12-19` and its weekday (0 Monday). */
export function dayLabel(date: string, weekday: number, long = false): string {
  const [, month, day] = date.split('-').map(Number);
  const name = WEEKDAYS[weekday] ?? '';
  return `${long ? name : name.slice(0, 3)} ${day} ${MONTHS[month - 1] ?? ''}`;
}

export function isWeekend(weekday: number): boolean {
  return weekday >= 5;
}

/** `17:00–18:00`. */
export function hourRange(hour: number): string {
  const pad = (h: number) => `${String(h % 24).padStart(2, '0')}:00`;
  return `${pad(hour)}–${pad(hour + 1)}`;
}

/** `20 Dec, 11:42` in the dashboard's time zone. */
export function timeLabel(iso: string, timeZone: string): string {
  const at = Date.parse(iso);
  if (!Number.isFinite(at)) return '–';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(at);
}

export interface Change {
  /** `+12%`, `−30%`, `new`, `no change`. */
  readonly text: string;
  readonly direction: 'up' | 'down' | 'flat';
}

/** How `current` compares with `previous`. */
export function change(current: number, previous: number): Change {
  if (previous <= 0) {
    return current > 0
      ? { text: 'new', direction: 'up' }
      : { text: 'no change', direction: 'flat' };
  }
  const ratio = Math.round(((current - previous) / previous) * 100);
  if (ratio === 0) return { text: 'no change', direction: 'flat' };
  return ratio > 0
    ? { text: `+${ratio}%`, direction: 'up' }
    : { text: `−${Math.abs(ratio)}%`, direction: 'down' };
}

/** `compare-crocodile` → `Compare crocodile`, for ids the catalog doesn't know. */
function prettify(id: string): string {
  const words = id.replaceAll(/[-_]+/g, ' ').trim();
  return words ? words[0].toUpperCase() + words.slice(1) : '(unknown)';
}

/** Names for games, levels and pages, from the app's catalog in English. */
export function usageNames(catalog: readonly World[]) {
  const games = new Map<string, string>();
  for (const world of catalog)
    for (const chapter of world.chapters)
      games.set(chapter.id, english[chapter.title] ?? chapter.id);

  const game = (id: string) => games.get(id) ?? prettify(id);

  const level = (id: string) => {
    const found = findLevel(catalog, id);
    if (!found) return { name: prettify(id), detail: id };
    const position = found.chapter.levels.indexOf(found.level) + 1;
    return {
      name: `${game(found.chapter.id)} · level ${position}`,
      detail: english[found.level.title] ?? id,
    };
  };

  const page = (path: string): string => {
    if (path === '/' || path === '') return 'Home';
    if (path === '/start') return 'Welcome screen';
    if (path.startsWith('/start/')) return `Welcome: ${path.slice(7).replaceAll('-', ' ')}`;
    if (path === '/games') return 'Games list';
    if (path === '/hatchery') return 'Dragon hatchery';
    if (path === '/settings') return 'Settings';
    if (path === '/privacy') return 'Privacy page';
    if (path === '/book') return 'School book';
    if (path.startsWith('/account')) return 'Grown-up pages';
    if (path.startsWith('/admin')) return 'These admin pages';
    const adventure = /^\/adventure\/([\w-]+)/.exec(path);
    if (adventure) return level(adventure[1]).name;
    const lesson = /^\/lesson\/([\w-]+)/.exec(path);
    if (lesson) return `Book lesson ${lesson[1]}`;
    return path;
  };

  return { game, level, page };
}

export type UsageNames = ReturnType<typeof usageNames>;

const LANGUAGES: Record<string, string> = {
  en: 'English',
  de: 'German',
  es: 'Spanish',
  fr: 'French',
};
const BROWSERS: Record<string, string> = {
  chrome: 'Chrome',
  safari: 'Safari',
  firefox: 'Firefox',
  edge: 'Edge',
  other: 'Other',
};
const DEVICES: Record<string, string> = { phone: 'Phone', tablet: 'Tablet', desktop: 'Computer' };
const FALLBACKS: Record<string, string> = {
  'no-webgl': 'No 3D support (WebGL)',
  'world-failed': 'The 3D world failed to load',
  'context-lost': 'The device dropped the 3D picture',
};

export const language = (code: string) => LANGUAGES[code] ?? code;
export const browser = (code: string) => BROWSERS[code] ?? prettify(code);
export const device = (code: string) => DEVICES[code] ?? prettify(code);
export const fallback = (code: string) => FALLBACKS[code] ?? prettify(code);

export function country(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return code === 'unknown' ? 'Unknown' : code;
  return regions?.of(code) ?? code;
}

/** `music:off` → `Music: off`, `language:de` → `Language: German`. */
export function setting(value: string): string {
  const [name = '', state = ''] = value.split(':');
  const shown = name === 'language' ? language(state) : state;
  return `${prettify(name)}: ${shown}`;
}

/** Commit hashes are long; the first seven characters name a version well enough. */
export function version(app: string): string {
  return /^[0-9a-f]{12,}$/i.test(app) ? app.slice(0, 7) : app;
}
