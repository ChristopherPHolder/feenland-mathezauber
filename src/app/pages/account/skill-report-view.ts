import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '@feenland/ui';
import { findLevel, WORLD_CATALOG } from '../../core/catalog';
import { LocaleService } from '../../core/locale';
import type { SkillReport, SkillResult } from '../../core/skills/skill-report';
import { skillTranslator } from './skill-text';

/**
 * What a child can do, is getting there with and finds tricky, per maths skill (issue #620).
 * A tricky skill links to the level that practises it; with too little played it says so.
 */
@Component({
  selector: 'app-skill-report-view',
  imports: [Icon, RouterLink],
  template: `
    <p class="week">
      @if (report().week.rounds > 0) {
        <strong>{{ s('week') }}</strong> {{ week() }}
      } @else {
        {{ s('weekNone') }}
      }
    </p>
    @if (groups().length > 0) {
      <div class="groups">
        @for (group of groups(); track group.standing) {
          <section [class]="'group is-' + group.standing">
            <div class="group-title" role="heading" [attr.aria-level]="headingLevel()">
              <ui-icon [kind]="group.icon" />{{ s(group.standing) }}
            </div>
            <ul>
              @for (result of group.results; track result.skill) {
                <li>
                  <span class="skill">{{ s(result.name) }}</span>
                  @if (result.fromStars) {
                    <span class="detail">{{ s('byStars') }}</span>
                  } @else {
                    <span class="bar" aria-hidden="true"
                      ><span [style.inline-size.%]="(100 * result.correct) / result.tasks"></span
                    ></span>
                    <span class="detail">{{
                      s('rightOf', {
                        n: locale.format(result.correct),
                        total: locale.format(result.tasks),
                      })
                    }}</span>
                  }
                  @if (group.standing === 'tricky') {
                    <a class="practise" [routerLink]="['/adventure', result.practise.id]"
                      ><ui-icon kind="play" /><span>{{ practise(result) }}</span></a
                    >
                  }
                </li>
              }
            </ul>
          </section>
        }
      </div>
      @if (report().tricky.length === 0) {
        <p class="note">{{ s('noneTricky') }}</p>
      }
    } @else {
      <div class="empty">
        <strong>{{ s('emptyTitle') }}</strong>
        <p>{{ s('emptyText') }}</p>
      </div>
    }
    @if (report().early.length > 0) {
      <p class="note">
        <strong>{{ s('early') }}</strong> {{ early() }}
      </p>
    }
  `,
  styleUrl: './skill-report-view.css',
})
export class SkillReportView {
  readonly report = input.required<SkillReport>();
  /** The level of the group headings, one below the heading over the report. */
  readonly headingLevel = input.required<number>();
  protected readonly s = skillTranslator();
  protected readonly locale = inject(LocaleService);
  private readonly catalog = inject(WORLD_CATALOG, { optional: true }) ?? [];

  protected readonly groups = computed(() => {
    const { can, almost, tricky } = this.report();
    const named = (results: readonly SkillResult[]) =>
      results.map((result) => ({ ...result, name: `skill_${result.skill}` as const }));
    return [
      { standing: 'can' as const, icon: 'check' as const, results: named(can) },
      { standing: 'almost' as const, icon: 'star' as const, results: named(almost) },
      { standing: 'tricky' as const, icon: 'book' as const, results: named(tricky) },
    ].filter(({ results }) => results.length > 0);
  });

  protected readonly week = computed(() => {
    const { rounds, seconds, skills } = this.report().week;
    const minutes = new Intl.NumberFormat(this.locale.locale(), {
      style: 'unit',
      unit: 'minute',
      unitDisplay: 'short',
    }).format(Math.ceil(seconds / 60));
    return [
      rounds === 1 ? this.s('roundsOne') : this.s('roundsMany', { n: this.locale.format(rounds) }),
      minutes,
      ...(skills === 0
        ? []
        : [skills === 1 ? this.s('skillsOne') : this.s('skillsMany', { n: skills })]),
    ].join(' · ');
  });

  /** Some skill names hold a comma or a colon, so a middle dot parts them. */
  protected readonly early = computed(() =>
    this.report()
      .early.map((skill) => this.s(`skill_${skill}`))
      .join(' · '),
  );

  protected practise({ practise }: SkillResult) {
    const found = findLevel(this.catalog, practise.id);
    return this.s('practise', {
      game: found ? this.locale.t(found.chapter.title) : '',
      level: this.locale.t(practise.title),
    });
  }
}
