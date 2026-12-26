import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon, type IconKind } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import type { SkillArea, SkillState } from '../../core/skills/skill-map';
import { skillTranslator } from './skill-text';

/** The mark of each state; what was played too little or never has an empty circle. */
const MARKS: Readonly<Record<SkillState, IconKind | null>> = {
  can: 'check',
  almost: 'star',
  tricky: 'book',
  early: null,
  new: null,
};
const LABELS = {
  can: 'can',
  almost: 'almost',
  tricky: 'tricky',
  early: 'stateEarly',
  new: 'stateNew',
} as const satisfies Readonly<Record<SkillState, string>>;
const STATES = ['can', 'almost', 'tricky', 'early', 'new'] as const;

/**
 * Every skill there is, area by area, with how it is going and one level per area to try next
 * (issue #872): so a grown-up also sees what the child has never met.
 */
@Component({
  selector: 'app-skill-map-view',
  imports: [Icon, RouterLink],
  template: `
    <ul class="key" aria-hidden="true">
      @for (state of states; track state) {
        <li>
          <span [class]="'mark is-' + state">
            @if (marks[state]; as icon) {
              <ui-icon [kind]="icon" />
            }
          </span>
          {{ s(labels[state]) }}
        </li>
      }
    </ul>
    <div class="areas">
      @for (area of named(); track area.id) {
        <section class="area">
          <div class="title">
            <div class="name" role="heading" [attr.aria-level]="headingLevel()">
              {{ s(area.name) }}
            </div>
            <span class="tried">{{ area.tried }}</span>
          </div>
          <ul class="skills">
            @for (skill of area.skills; track skill.skill) {
              <li [class.is-untried]="skill.state === 'new'">
                <span [class]="'mark is-' + skill.state" aria-hidden="true">
                  @if (marks[skill.state]; as icon) {
                    <ui-icon [kind]="icon" />
                  }
                </span>
                <span
                  >{{ s(skill.name) }}<span class="sr-only">: {{ s(labels[skill.state]) }}</span>
                </span>
              </li>
            }
          </ul>
          @if (area.next; as next) {
            <a class="next" [routerLink]="['/adventure', next.level.id]"
              ><ui-icon kind="play" /><span>{{ next.text }}</span></a
            >
          }
        </section>
      }
    </div>
  `,
  styleUrl: './skill-map-view.css',
})
export class SkillMapView {
  readonly areas = input.required<readonly SkillArea[]>();
  /** The level of the areas' headings, one below the heading over the map. */
  readonly headingLevel = input.required<number>();
  protected readonly s = skillTranslator();
  private readonly locale = inject(LocaleService);
  protected readonly states = STATES;
  protected readonly marks = MARKS;
  protected readonly labels = LABELS;

  protected readonly named = computed(() =>
    this.areas().map((area) => ({
      id: area.id,
      name: `area_${area.id}` as const,
      tried: this.s('tried', { n: area.tried, total: area.skills.length }),
      skills: area.skills.map((skill) => ({ ...skill, name: `skill_${skill.skill}` as const })),
      next: area.next && {
        level: area.next.level,
        text: this.s('tryNext', {
          game: this.locale.t(area.next.chapter.title),
          level: this.locale.t(area.next.level.title),
        }),
      },
    })),
  );
}
