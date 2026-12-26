import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WORLD_CATALOG } from '../../core/catalog';
import { levelSums, PlayLog } from '../../core/play-log';
import { Players } from '../../core/players/players';
import { ProgressService } from '../../core/progress';
import { ageYear } from '../../core/adventure/level-years';
import { skillMap } from '../../core/skills/skill-map';
import { REPORT_DAYS, skillReport } from '../../core/skills/skill-report';
import { SkillMapView } from './skill-map-view';
import { SkillReportView } from './skill-report-view';
import { skillTranslator } from './skill-text';

const DAY = 24 * 60 * 60 * 1000;

/**
 * The skill report of whoever plays on this device, from what the browser keeps (issue #620):
 * a family without an account sees it too, and nothing is sent anywhere.
 */
@Component({
  selector: 'app-device-progress',
  imports: [RouterLink, SkillMapView, SkillReportView],
  template: `
    @if (player(); as player) {
      <h1>{{ player.name ? s('titleOf', { name: player.name }) : s('titlePlain') }}</h1>
      <p class="lead">{{ s('deviceLead') }}</p>
      <app-skill-report-view [report]="report()" [headingLevel]="2" />
      <section aria-labelledby="map-title">
        <h2 id="map-title">{{ s('mapTitle') }}</h2>
        <p class="lead">{{ s('mapLead') }}</p>
        <app-skill-map-view [areas]="areas()" [headingLevel]="3" />
      </section>
      <p class="place">{{ s('devicePlace') }}</p>
    } @else {
      <h1>{{ s('titlePlain') }}</h1>
      <p class="lead">{{ s('noPlayer') }}</p>
      <a class="button primary" routerLink="/start">{{ s('choosePlayer') }}</a>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    h1 {
      margin: 0 0 var(--space-small);
      font-size: clamp(28px, 3.4vw, 40px);
      line-height: 1.15;
      overflow-wrap: anywhere;
    }
    h2 {
      margin: var(--space-large) 0 var(--space-small);
      font-size: clamp(22px, 2.6vw, 28px);
    }
    .lead,
    .place {
      max-width: 62ch;
      line-height: 1.5;
    }
    .place {
      margin-top: var(--space-large);
      color: var(--muted);
      font-size: 16px;
    }
  `,
})
export class DeviceProgress {
  protected readonly s = skillTranslator();
  protected readonly player = inject(Players).current;
  private readonly log = inject(PlayLog);
  private readonly progress = inject(ProgressService);
  private readonly catalog = inject(WORLD_CATALOG, { optional: true }) ?? [];
  private readonly openedAt = Date.now();

  private readonly played = computed(() => {
    const rounds = this.log.rounds();
    return {
      recent: levelSums(rounds, this.openedAt - REPORT_DAYS * DAY),
      week: levelSums(rounds, this.openedAt - 7 * DAY),
      stars: this.progress.progress().stars ?? {},
    };
  });
  protected readonly report = computed(() => skillReport(this.catalog, this.played()));
  protected readonly areas = computed(() =>
    skillMap(this.catalog, this.report(), this.played(), ageYear(this.player()?.age ?? null)),
  );
}
