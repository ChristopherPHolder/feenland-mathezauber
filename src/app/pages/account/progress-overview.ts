import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { Avatar } from '@feenland/ui';
import { findLevel, WORLD_CATALOG } from '../../core/catalog';
import { GrownUpApi, type KidOverview, type LevelPlay } from '../../core/accounts/grown-up-api';
import { LocaleService } from '../../core/locale';
import { avatarLook } from '../../core/players/player-colours';
import { loadable } from './loadable';
import { accountTranslator, errorMessage, shortDate } from './account-text';
import { AvatarPicturePipe } from '../../shared/three/hero/avatar-picture.pipe';

const PERIODS = [7, 30, 90] as const;

/**
 * How each kid of a family or classroom is getting on (`GET /api/groups/:id/overview`): time
 * played, rounds, stars and levels in the chosen period, and per kid the levels they played,
 * most recent first. Grown-ups' own play is never in it.
 */
@Component({
  selector: 'app-progress-overview',
  imports: [AvatarPicturePipe, Avatar],
  templateUrl: './progress-overview.html',
  styleUrl: './progress-overview.css',
})
export class ProgressOverview {
  protected readonly t = accountTranslator();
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
