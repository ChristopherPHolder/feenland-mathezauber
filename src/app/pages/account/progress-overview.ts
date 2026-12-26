import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { Avatar, Loader } from '@feenland/ui';
import { findLevel, WORLD_CATALOG } from '../../core/catalog';
import { GrownUpApi, type KidOverview, type LevelPlay } from '../../core/accounts/grown-up-api';
import { LocaleService } from '../../core/locale';
import { avatarLook } from '../../core/players/player-colours';
import { loadable } from '../../shared/loadable';
import { accountTranslator, errorMessage, shortDate } from './account-text';
import { ageYear } from '../../core/adventure/level-years';
import { skillMap } from '../../core/skills/skill-map';
import { REPORT_DAYS, skillReport } from '../../core/skills/skill-report';
import { skillTranslator } from './skill-text';
import { SkillMapView } from './skill-map-view';
import { SkillReportView } from './skill-report-view';
import { AvatarPicturePipe } from '../../shared/three/hero/avatar-picture.pipe';

const PERIODS = [7, 30, 90] as const;
/** A family sees every report at once; a class picks a kid. */
const OPEN_REPORTS = 3;

/**
 * How each kid of a family or classroom is getting on (`GET /api/groups/:id/overview`): time
 * played, rounds, stars and levels in the chosen period, and per kid the levels they played,
 * most recent first. Below the table, what each kid can do per maths skill. Grown-ups' own play is never in it.
 */
@Component({
  selector: 'app-progress-overview',
  imports: [AvatarPicturePipe, Avatar, SkillMapView, SkillReportView, Loader],
  templateUrl: './progress-overview.html',
  styleUrl: './progress-overview.css',
})
export class ProgressOverview {
  protected readonly t = accountTranslator();
  protected readonly s = skillTranslator();
  private readonly api = inject(GrownUpApi);
  private readonly locale = inject(LocaleService);
  private readonly catalog = inject(WORLD_CATALOG, { optional: true }) ?? [];
  protected readonly errorKey = errorMessage;
  protected readonly periods = PERIODS;
  protected readonly days = signal<(typeof PERIODS)[number]>(7);
  private readonly groupId = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('group') ?? '')),
    { initialValue: '' },
  );
  protected readonly group = loadable({
    params: () => this.groupId() || undefined,
    loader: ({ params }) => this.api.group(params),
  });
  protected readonly overview = loadable({
    params: () => (this.groupId() ? { id: this.groupId(), days: this.days() } : undefined),
    loader: ({ params }) => this.api.overview(params.id, params.days),
  });
  protected readonly kids = computed(() => this.overview.value()?.kids ?? []);

  /** The skill reports have their own period, so choosing one for the table leaves them alone. */
  protected readonly skills = loadable({
    params: () => this.groupId() || undefined,
    loader: async ({ params }) => {
      const [recent, week] = await Promise.all([
        this.api.overview(params, REPORT_DAYS, { savedStars: true }),
        this.api.overview(params, 7),
      ]);
      return { recent: recent.kids, week: week.kids };
    },
  });
  protected readonly reports = computed(() => {
    const { recent = [], week = [] } = this.skills.value() ?? {};
    return recent.map((kid) => {
      const played = {
        recent: kid.levels,
        week: week.find(({ id }) => id === kid.id)?.levels ?? [],
        stars: kid.savedStars ?? {},
      };
      const report = skillReport(this.catalog, played);
      return {
        id: kid.id,
        name: kid.name,
        open: recent.length <= OPEN_REPORTS,
        report,
        areas: skillMap(this.catalog, report, played, ageYear(null)),
      };
    });
  });

  protected avatarOf(kid: KidOverview) {
    return avatarLook(kid.avatar, 'blue');
  }

  /** Minutes, rounded up so a short round never shows as nothing. */
  protected minutes(seconds: number) {
    return new Intl.NumberFormat(this.locale.locale(), {
      style: 'unit',
      unit: 'minute',
      unitDisplay: 'short',
    }).format(Math.ceil(seconds / 60));
  }

  protected number(value: number) {
    return this.locale.format(value);
  }

  /** Rounds from before the games counted answers have neither: a dash, not a zero. */
  protected answers(play: LevelPlay, value: number) {
    return play.correct + play.mistakes > 0 ? this.number(value) : '–';
  }

  protected date(iso: string | undefined) {
    return iso ? shortDate(this.locale.locale(), iso) : '–';
  }

  protected gameName(play: LevelPlay) {
    const found = findLevel(this.catalog, play.level);
    return found ? this.locale.t(found.chapter.title) : play.game;
  }

  protected levelName(play: LevelPlay) {
    const found = findLevel(this.catalog, play.level);
    return found ? this.locale.t(found.level.title) : play.level;
  }
}
