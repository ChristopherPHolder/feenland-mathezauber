import { DOCUMENT } from '@angular/common';
import {
  effect,
  inject,
  InjectionToken,
  Injector,
  isDevMode,
  Service,
  untracked,
} from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { findLevel, WORLD_CATALOG } from '../catalog';
import { LocaleService } from '../locale';
import { MotionPreference } from '../motion';
import { PlaytestStore } from '../playtest-store';
import { saved } from '../saved';
import {
  anonymousPage,
  campaignTags,
  USAGE_DEVICES,
  USAGE_ENDPOINT,
  type UsageBatch,
  type UsageEvent,
  type UsageEventName,
} from './usage-events';

/** The commit the build came from, set in vite.config.ts. */
declare const __FEENLAND_BUILD__: string | undefined;

/**
 * Sends one batch. `null` when nothing may be sent: in development, in tests, on request, or in
 * a browser driven by automation (Playwright, Puppeteer, Selenium set `navigator.webdriver`), so
 * screenshot runs and checks against the live site never count as visits.
 */
export type UsageTransport = (batch: UsageBatch) => void;

export const USAGE_TRANSPORT = new InjectionToken<UsageTransport | null>('USAGE_TRANSPORT', {
  providedIn: 'root',
  factory: () => {
    const navigator = inject(DOCUMENT).defaultView?.navigator;
    if (isDevMode() || typeof navigator?.sendBeacon !== 'function') return null;
    // Global Privacy Control and Do Not Track switch the statistics off, no questions asked.
    const signals = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (signals.globalPrivacyControl === true || navigator.doNotTrack === '1') return null;
    if (navigator.webdriver === true) return null;
    return (batch) => {
      const body = new Blob([JSON.stringify(batch)], { type: 'application/json' });
      navigator.sendBeacon(USAGE_ENDPOINT, body);
    };
  },
});

/** `?test` on the first page: a tester's browser, which never counts (AGENTS.md). */
export const TEST_PARAMETER = 'test';
const FLUSH_AFTER_MS = 4_000;
const FLUSH_AT_EVENTS = 20;
const MAX_ERRORS_PER_VISIT = 5;
/** A losing fanfare this soon after a recorded result belongs to that same round. */
const SAME_ROUND_MS = 3_000;
/** A round left after less active play than this was only a peek, not a quit. */
const MIN_QUIT_SECONDS = 3;
/** The characters a detail may hold; the Worker drops a detail with anything else. */
const DETAIL_UNSAFE = /[^\p{L}\p{N} .,:;'"()[\]{}<>=!?_/#@&+*%$-]/gu;

/** The level a path plays, if it is a level's page. */
export interface LevelPage {
  readonly game: string;
  readonly level: string;
}

/**
 * The level a path opens: `/adventure/<level>` or a school-book lesson played in a game,
 * `/lesson/<lesson>/<game>`. The game is the level's chapter in the catalog.
 */
export function levelPage(
  catalog: Parameters<typeof findLevel>[0],
  path: string,
): LevelPage | undefined {
  const [first, second, third] = path.split('/').filter(Boolean);
  if (first === 'lesson' && second && third) return { game: third, level: second };
  if (first !== 'adventure' || !second) return undefined;
  const game = findLevel(catalog, second)?.chapter.id ?? second.replace(/-\d+$/, '');
  return { game, level: second };
}

/** An error's name and message, short and without web addresses, as a detail. */
export function errorDetail(error: unknown): string {
  const raw =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : `${typeof error}: ${String(error)}`;
  return (
    raw
      .replace(/(?:https?|blob|data):\S+/g, '<url>')
      .replace(DETAIL_UNSAFE, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120) || 'unknown'
  );
}

function randomVisitId(view: Window | null): string {
  const bytes = new Uint8Array(9);
  view?.crypto?.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(36).padStart(2, '0')).join('');
}

/**
 * Anonymous usage statistics (docs/analytics.md, issue #509).
 *
 * The app tells it what happens (a page, a level opened, a round won, lost or left) and it sends
 * small batches to the app's own Worker. It never stores anything on the device for this and
 * never reads saved progress: the visit id lives in memory for one open tab, so a returning
 * child cannot be recognised. Parents can switch it off in Settings; Global Privacy Control and
 * Do Not Track switch it off too.
 */
@Service()
export class UsageAnalytics {
  private readonly document = inject(DOCUMENT);
  private readonly transport = inject(USAGE_TRANSPORT);
  private readonly catalog = inject(WORLD_CATALOG);
  private readonly locale = inject(LocaleService);
  private readonly injector = inject(Injector);
  /** The parent's "no statistics" choice; the one thing kept on the device, at their request. */
  private readonly declined = saved('feenland.statistics-off', (stored) => stored === true);
  private readonly visit = randomVisitId(this.document.defaultView);
  private queue: UsageEvent[] = [];
  private timer?: ReturnType<typeof setTimeout>;
  private started = false;
  private errors = new Set<string>();
  /** The last finish, still queued, in case the losing fanfare follows it (a lost race). */
  private lastFinish?: { readonly event: UsageEvent; readonly at: number };
  /** The level being played and the active (visible) time of its current round. */
  private playing?: LevelPage & {
    inRound: boolean;
    roundSeen: boolean;
    activeMs: number;
    since: number | null;
  };

  /** Looked up when needed, so the error handler and the router can both depend on this. */
  private get router() {
    return this.injector.get(Router);
  }

  /** Whether statistics are sent: Settings shows it as a switch. */
  readonly sharing = () => !this.declined();

  setSharing(on: boolean) {
    this.declined.set(!on);
    if (!on) {
      this.queue = [];
      clearTimeout(this.timer);
    }
  }

  /**
   * Starts recording the visit. The app calls it once, at startup. A first page opened with
   * `?test` is someone checking the app, not a player: it switches the statistics off in this
   * browser, the same as the Settings switch, before anything is sent.
   */
  start() {
    if (this.started) return;
    this.started = true;
    const params = new URLSearchParams(this.document.location.search);
    if (params.has(TEST_PARAMETER)) {
      this.setSharing(false);
    }
    const view = this.document.defaultView;
    const path = this.path(this.document.location.pathname);
    this.track('visit', {
      ...campaignTags((field) => params.get(field)),
      page: path,
      detail: this.referrer(),
      count: view?.matchMedia?.('(display-mode: standalone)').matches ? 1 : 0,
    });
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) this.navigated(this.path(event.urlAfterRedirects));
    });
    this.document.addEventListener('visibilitychange', () => {
      this.pauseClock(this.document.visibilityState === 'hidden');
      if (this.document.visibilityState === 'hidden') this.flush();
    });
    view?.addEventListener('pagehide', () => {
      this.leaveLevel();
      this.flush();
    });
    this.watchSettings();
  }

  /** A game's round got going (its music picked up), after the level's menus. */
  roundStarted() {
    const playing = this.playing;
    if (!playing || playing.roundSeen) return;
    playing.roundSeen = true;
    playing.inRound = true;
    this.restartClock();
  }

  /** A round ended with a result: the level was finished with these stars. */
  roundFinished(levelId: string, stars: number | undefined, mastered: boolean) {
    const playing = this.playing?.level === levelId ? this.playing : undefined;
    const event = this.track('level_finish', {
      game: playing?.game ?? levelPage(this.catalog, `/adventure/${levelId}`)?.game,
      level: levelId,
      stars: stars ?? 0,
      count: mastered ? 1 : 0,
      seconds: playing ? this.roundSeconds() : undefined,
    });
    this.lastFinish = event && { event, at: this.now() };
    this.endRound();
  }

  /** A round was lost: the losing fanfare played. */
  roundLost(kind: 'lose' | 'nearly' | 'time-up') {
    // A lost race records its result first and plays the sad trombone after: one round, one
    // outcome, so the finish just recorded becomes the loss, with its time and stars.
    const last = this.lastFinish;
    this.lastFinish = undefined;
    if (last && this.now() - last.at < SAME_ROUND_MS) {
      const index = this.queue.indexOf(last.event);
      if (index >= 0) this.queue[index] = { ...last.event, name: 'level_lost', detail: kind };
      return;
    }
    const playing = this.playing;
    if (!playing) return;
    this.track('level_lost', {
      game: playing.game,
      level: playing.level,
      detail: kind,
      seconds: this.roundSeconds(),
    });
    this.endRound();
  }

  /** A 3D world could not run and the 2D scene stayed. */
  rendered2d(reason: 'no-webgl' | 'world-failed' | 'context-lost') {
    this.track('render_2d', { page: this.path(this.router.url), detail: reason });
  }

  /** An uncaught error, at most a few per visit and each only once. */
  error(error: unknown) {
    const detail = errorDetail(error);
    if (this.errors.size >= MAX_ERRORS_PER_VISIT || this.errors.has(detail)) return;
    this.errors.add(detail);
    this.track('error', { page: this.path(this.router.url), detail });
  }

  /** Sends what is queued now. */
  flush() {
    clearTimeout(this.timer);
    this.timer = undefined;
    if (!this.queue.length || !this.transport || this.declined()) return;
    const events = this.queue;
    this.queue = [];
    try {
      this.transport({
        visit: this.visit,
        app: (typeof __FEENLAND_BUILD__ === 'string' && __FEENLAND_BUILD__) || 'dev',
        locale: this.locale.locale(),
        device: this.device(),
        events,
      });
    } catch {
      /* Statistics never get in the way of the game. */
    }
  }

  private track(
    name: UsageEventName,
    fields: Omit<UsageEvent, 'name'> = {},
  ): UsageEvent | undefined {
    if (!this.started || !this.transport || this.declined()) return undefined;
    const event: UsageEvent = { name, ...fields };
    this.queue.push(event);
    if (this.queue.length >= FLUSH_AT_EVENTS) this.flush();
    else this.timer ??= setTimeout(() => this.flush(), FLUSH_AFTER_MS);
    return event;
  }

  private navigated(path: string) {
    this.track('page', { page: path });
    const next = levelPage(this.catalog, path);
    if (next && next.level === this.playing?.level && next.game === this.playing.game) return;
    this.leaveLevel();
    if (!next) return;
    this.playing = { ...next, inRound: true, roundSeen: false, activeMs: 0, since: null };
    this.restartClock();
    this.track('level_open', { game: next.game, level: next.level });
  }

  /** Leaving a level in the middle of a round counts as giving up on it. */
  private leaveLevel() {
    const playing = this.playing;
    if (!playing) return;
    const seconds = this.roundSeconds();
    if (playing.inRound && seconds >= MIN_QUIT_SECONDS)
      this.track('level_quit', { game: playing.game, level: playing.level, seconds });
    this.playing = undefined;
  }

  private endRound() {
    if (!this.playing) return;
    this.playing.inRound = false;
    this.playing.roundSeen = false;
    this.restartClock();
  }

  /** Only time the page is visible counts: a tablet put down mid-level is not playing. */
  private restartClock() {
    if (!this.playing) return;
    this.playing.activeMs = 0;
    this.playing.since = this.document.visibilityState === 'hidden' ? null : this.now();
  }

  private pauseClock(hidden: boolean) {
    const playing = this.playing;
    if (!playing) return;
    if (hidden && playing.since !== null) {
      playing.activeMs += this.now() - playing.since;
      playing.since = null;
    } else if (!hidden && playing.since === null) {
      playing.since = this.now();
    }
  }

  private roundSeconds(): number {
    const playing = this.playing;
    if (!playing) return 0;
    const running = playing.since === null ? 0 : this.now() - playing.since;
    return Math.round((playing.activeMs + running) / 100) / 10;
  }

  private now() {
    return this.document.defaultView?.performance.now() ?? 0;
  }

  /** Switches flipped during this visit; the stored choices themselves are never reported. */
  private watchSettings() {
    // Looked up only now: creating these stores applies the saved choices to the page.
    const audio = this.injector.get(PlaytestStore);
    const motion = this.injector.get(MotionPreference);
    const watch = <T>(read: () => T, label: (value: T) => string) => {
      let previous = read();
      effect(
        () => {
          const value = read();
          untracked(() => {
            if (value !== previous) this.track('setting', { detail: label(value) });
            previous = value;
          });
        },
        { injector: this.injector },
      );
    };
    const onOff = (name: string) => (on: boolean) => `${name}:${on ? 'on' : 'off'}`;
    watch(
      () => this.locale.locale(),
      (value) => `language:${value}`,
    );
    watch(() => audio.audio().music, onOff('music'));
    watch(() => audio.audio().effects, onOff('effects'));
    watch(() => motion.calm(), onOff('calm-motion'));
  }

  private path(url: string): string {
    return anonymousPage((url.split(/[?#]/)[0] || '/').toLowerCase());
  }

  /** The site a visit came from, by domain only, when it is another site. */
  private referrer(): string | undefined {
    try {
      const from = new URL(this.document.referrer);
      return from.host && from.host !== this.document.location.host ? from.hostname : undefined;
    } catch {
      return undefined;
    }
  }

  /** Phone, tablet or desktop, from the kind of pointer and the size of the app's window. */
  private device(): (typeof USAGE_DEVICES)[number] {
    const view = this.document.defaultView;
    if (!view?.matchMedia?.('(pointer: coarse)').matches) return 'desktop';
    return Math.min(view.innerWidth, view.innerHeight) < 600 ? 'phone' : 'tablet';
  }
}
