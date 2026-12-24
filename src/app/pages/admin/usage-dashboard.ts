import {
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  inject,
  PendingTasks,
  signal,
  untracked,
} from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { AccountsError, accountsFetch } from '../../core/accounts/accounts-http';
import { GrownUps } from '../../core/accounts/grown-ups';
import { UsageAnalytics } from '../../core/analytics/usage-analytics';
import {
  rounds,
  USAGE_PERIODS,
  USAGE_REPORT_PATH,
  type UsagePeriod,
  type UsageReport,
  VISITORS_SINCE,
} from '../../core/analytics/usage-report';
import { WORLD_CATALOG } from '../../core/catalog';
import { AdminBar } from './admin-bar';
import { CountList, type CountItem } from './count-list';
import { DailyChart } from './daily-chart';
import { FunnelChart } from './funnel-chart';
import { HealthPanel } from './health-panel';
import { HeatGrid } from './heat-grid';
import { OutcomeTable, type OutcomeRow } from './outcome-table';
import { StatTiles, type StatTile } from './stat-tiles';
import {
  browser,
  change,
  count,
  country,
  dayLabel,
  device,
  language,
  minutes,
  percent,
  setting,
  timeLabel,
  usageNames,
} from './usage-format';
import { usageInsights } from './usage-insights';

/** What the page shows while it can't show the numbers. */
type View = 'checking' | 'signed-out' | 'hidden' | 'unavailable' | 'failed' | 'ready';

/** The report again every five minutes while the page is open and visible. */
const REFRESH_MS = 5 * 60_000;

/**
 * The owner's private usage dashboard at `/admin/usage` (issue #591). The Worker decides who may
 * read the numbers; anyone else sees the same "not available" note as for a missing page.
 */
@Component({
  selector: 'app-usage-dashboard',
  imports: [
    AdminBar,
    CountList,
    DailyChart,
    FunnelChart,
    HealthPanel,
    HeatGrid,
    OutcomeTable,
    RouterLink,
    StatTiles,
  ],
  templateUrl: './usage-dashboard.html',
  styleUrls: ['./usage-dashboard.css', './usage-table.css'],
})
export class UsageDashboard {
  protected readonly grownUps = inject(GrownUps);
  protected readonly usage = inject(UsageAnalytics);
  private readonly document = inject(DOCUMENT);
  private readonly meta = inject(Meta);
  private readonly pending = inject(PendingTasks);
  protected readonly names = usageNames(inject(WORLD_CATALOG));

  protected readonly periods = USAGE_PERIODS;
  protected readonly period = signal<UsagePeriod>(7);
  protected readonly report = signal<UsageReport | null>(null);
  protected readonly loading = signal(false);
  private readonly failure = signal<View | null>(null);
  private asked = 0;

  protected readonly view = computed<View>(() => {
    const status = this.grownUps.status();
    if (status === 'unknown') return 'checking';
    if (status === 'signed-out') return 'signed-out';
    const failure = this.failure();
    if (failure && !this.report()) return failure;
    return this.report() ? 'ready' : 'checking';
  });

  /** A refresh failed while older numbers are still on screen. */
  protected readonly refreshFailed = computed(() => !!this.failure() && !!this.report());

  protected readonly insights = computed(() => {
    const report = this.report();
    return report ? usageInsights(report, this.names) : [];
  });

  protected readonly tiles = computed((): StatTile[] => {
    const r = this.report();
    if (!r) return [];
    const against = `vs ${r.days} days before`;
    const trend = (pick: (day: UsageReport['daily'][number]) => number) => r.daily.map(pick);
    const ended = rounds(r.totals);
    const counted = r.daily.flatMap((day) => (day.visitors === null ? [] : [day.visitors]));
    const today = counted.at(-1);
    // Today isn't over, so the average leaves it out.
    const whole = counted.slice(0, -1);
    return [
      {
        label: 'Unique visitors today',
        value: today === undefined ? '–' : count(today),
        detail: whole.length
          ? `${count(whole.reduce((sum, n) => sum + n, 0) / whole.length)} a day on average before`
          : `Counted from ${dayLabel(VISITORS_SINCE, 4)}`,
        trend: counted,
      },
      {
        label: 'Visits',
        value: count(r.totals.visits),
        detail: `${count(r.totals.visits / Math.max(1, r.daily.length))} a day on average`,
        change: { ...change(r.totals.visits, r.previous.visits), goodWhenUp: true, against },
        trend: trend((day) => day.visits),
      },
      {
        label: 'Played a level',
        value: count(r.totals.playingVisits),
        detail: `${percent(r.totals.playingVisits, r.totals.visits)} of visits`,
        change: {
          ...change(r.totals.playingVisits, r.previous.playingVisits),
          goodWhenUp: true,
          against,
        },
        trend: trend((day) => day.playingVisits),
      },
      {
        label: 'Rounds finished',
        value: count(r.totals.finished),
        detail: ended
          ? `${percent(r.totals.finished, ended)} of ${count(ended)} rounds`
          : 'No rounds yet',
        change: { ...change(r.totals.finished, r.previous.finished), goodWhenUp: true, against },
        trend: trend((day) => day.finished),
      },
      {
        label: 'Time spent playing',
        value: minutes(r.totals.playMinutes),
        detail: r.totals.playingVisits
          ? `${minutes(r.totals.playMinutes / r.totals.playingVisits)} per playing visit`
          : 'Inside rounds only',
        change: {
          ...change(r.totals.playMinutes, r.previous.playMinutes),
          goodWhenUp: true,
          against,
        },
        trend: trend((day) => day.playMinutes),
      },
    ];
  });

  protected readonly accountTiles = computed((): StatTile[] => {
    const a = this.report()?.accounts;
    if (!a) return [];
    const fresh = (n: number) => (n ? `${count(n)} new in this period` : 'None new in this period');
    return [
      {
        label: 'Grown-up accounts',
        value: count(a.grownUps),
        detail: fresh(a.newGrownUps),
        trend: a.signUpsDaily,
      },
      { label: 'Kid profiles', value: count(a.kids), detail: fresh(a.newKids) },
      { label: 'Families and classes', value: count(a.groups), detail: fresh(a.newGroups) },
      {
        label: 'Synced rounds',
        value: count(a.syncedRounds),
        detail: `from ${count(a.syncedPlayers)} signed-in ${a.syncedPlayers === 1 ? 'player' : 'players'}`,
      },
    ];
  });

  protected readonly gameRows = computed((): OutcomeRow[] =>
    (this.report()?.games ?? []).map((game) => ({
      ...game,
      key: game.game,
      name: this.names.game(game.game),
    })),
  );

  protected readonly levelRows = computed((): OutcomeRow[] =>
    (this.report()?.levels ?? []).map((level) => {
      const named = this.names.level(level.level);
      return { ...level, key: level.level, name: named.name, detail: named.detail };
    }),
  );

  protected readonly lists = computed(() => {
    const r = this.report();
    if (!r) return [];
    const map = (items: readonly { value: string; count: number }[], name: (v: string) => string) =>
      items.map((item): CountItem => ({ label: name(item.value), count: item.count }));
    const same = (value: string) => value;
    return [
      { title: 'Device', items: map(r.devices, device) },
      { title: 'Browser', items: map(r.browsers, browser) },
      { title: 'App language', items: map(r.languages, language) },
      { title: 'Country', items: map(r.countries, country) },
      { title: 'Came from', items: map(r.referrers, same) },
      {
        title: 'Opened from',
        items: [
          { label: 'Home-screen app', count: r.installed.app },
          { label: 'Browser tab', count: r.installed.browser },
        ].filter((item) => item.count > 0),
      },
      {
        title: 'First page of the visit',
        items: map(r.entryPages, (path) => this.names.page(path)),
      },
      {
        title: 'Most viewed pages',
        items: r.pages.map((page) => ({ label: this.names.page(page.page), count: page.views })),
      },
      { title: 'Settings switched', items: map(r.settings, setting) },
    ];
  });

  protected readonly updated = computed(() => {
    const r = this.report();
    if (!r) return '';
    const first = r.daily[0];
    const last = r.daily[r.daily.length - 1];
    const span =
      first && last
        ? `${dayLabel(first.date, first.weekday)} – ${dayLabel(last.date, last.weekday)}`
        : '';
    return `${span} · updated ${timeLabel(r.to, r.timeZone)}`;
  });

  constructor() {
    this.meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });
    const title = this.document.title;
    this.document.title = 'Usage · Scoluna';
    void this.grownUps.ready();

    effect(() => {
      const period = this.period();
      if (this.grownUps.status() !== 'signed-in') return;
      untracked(() => this.load(period));
    });

    const timer = setInterval(() => {
      if (this.document.visibilityState === 'visible' && this.view() === 'ready') this.reload();
    }, REFRESH_MS);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      this.meta.removeTag('name="robots"');
      this.document.title = title;
    });
  }

  protected choose(period: UsagePeriod) {
    this.period.set(period);
  }

  protected reload() {
    this.load(this.period());
  }

  protected countThisDevice(on: boolean) {
    this.usage.setSharing(on);
  }

  private load(period: UsagePeriod) {
    const request = ++this.asked;
    this.loading.set(true);
    this.failure.set(null);
    this.pending.run(() =>
      accountsFetch<UsageReport>('GET', `${USAGE_REPORT_PATH}?days=${period}`).then(
        (report) => {
          if (request !== this.asked) return;
          this.report.set(report);
          this.loading.set(false);
        },
        (error: unknown) => {
          if (request !== this.asked) return;
          this.loading.set(false);
          const status = error instanceof AccountsError ? error.status : 0;
          // Someone else's account sees nothing; a new period after an error starts afresh.
          if (status === 404 || status === 401) this.report.set(null);
          this.failure.set(
            status === 404 || status === 401 ? 'hidden' : status === 503 ? 'unavailable' : 'failed',
          );
        },
      ),
    );
  }
}
