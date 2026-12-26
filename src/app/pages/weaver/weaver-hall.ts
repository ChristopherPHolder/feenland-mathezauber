import { Component, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import type { MessageKey } from '../../core/messages';
import { rowOf, type BeadId } from './weaver-beads';
import { WeaverBlanket } from './weaver-blanket';
import { weaverText, type WeaverMessageKey } from './weaver-messages';
import { WeaverScores, type Design } from './weaver-scores';

/** The beads of an own ribbon, there and back again for a mirrored one. */
export const designBeads = ({ beads, mirror }: Pick<Design, 'beads' | 'mirror'>): BeadId[] =>
  mirror ? [...beads, ...[...beads].reverse()] : [...beads];

/** Pennants along a cord that hangs in four bows, each 300 wide and 18 deep. */
const FLAGS = Array.from({ length: 28 }, (_, n) => {
  const x = 14 + n * 42.4;
  const drop = (at: number) => {
    const k = at / 300;
    const bow = k % 1;
    return 8 + 72 * bow * (1 - bow);
  };
  const colors = ['#c83c5e', '#f2b632', '#1f8f86', '#6d4fc0'];
  return {
    path: `M${x} ${drop(x)}L${x + 27} ${drop(x + 27)}L${x + 13.5} ${drop(x + 13.5) + 32}Z`,
    color: colors[n % colors.length],
  };
});

/**
 * The festival hall: every level's blanket on its hook, made of the child's own rows, and the
 * ribbons from the child's own loom. An empty hook leads to its level.
 */
@Component({
  selector: 'app-weaver-hall',
  imports: [RouterLink, Icon, WeaverBlanket],
  template: `<section class="hall" aria-labelledby="hall-title">
    <div class="head">
      <button type="button" class="back button secondary" (click)="back.emit()">
        <ui-icon kind="back" />{{ t('hallBack') }}
      </button>
      <h2 id="hall-title">{{ t('hallTitle') }}</h2>
    </div>
    <svg
      class="garland"
      viewBox="0 0 1200 74"
      preserveAspectRatio="xMidYMin slice"
      aria-hidden="true"
    >
      <path class="cord" d="M0 8Q150 44 300 8Q450 44 600 8Q750 44 900 8Q1050 44 1200 8" />
      @for (flag of flags; track $index) {
        <path [attr.d]="flag.path" [attr.fill]="flag.color" />
      }
    </svg>
    <h3>{{ t('hallLevels') }}</h3>
    <ul class="wall">
      @for (hook of scores.blankets(); track hook.stage; let n = $index) {
        <li>
          <a
            [routerLink]="['/adventure', 'weaver-' + hook.stage]"
            [attr.aria-label]="
              t(hook.rows ? 'hallBlanket' : 'hallEmpty', { n: n + 1 }) +
              ' · ' +
              i.t(title(hook.stage))
            "
            (click)="hook.stage === current() && back.emit()"
          >
            <app-weaver-blanket
              [class.woven]="hook.rows"
              [style.--i]="n"
              [rows]="hook.rows"
              [color]="hook.stage - 1"
              [columns]="8"
              [hold]="7"
            />
            <span class="tag" [class.here]="hook.stage === current()">{{ n + 1 }}</span>
          </a>
        </li>
      }
    </ul>
    @if (!scores.woven()) {
      <p class="note">{{ t('hallHelp') }}</p>
    }
    <h3>{{ t('hallOwn') }}</h3>
    @if (scores.own().length) {
      <ul class="own">
        @for (design of scores.own(); track $index; let n = $index) {
          <li>
            <app-weaver-blanket [rows]="[row(design)]" [color]="design.color" />
            <span class="sr-only">{{
              t('hallOwnRibbon', { n: n + 1, beads: names(design) })
            }}</span>
            <button
              type="button"
              class="down"
              (click)="takeDown(n)"
              [attr.aria-label]="t('hallTakeDown', { n: n + 1 })"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </li>
        }
      </ul>
    } @else {
      <p class="note">{{ t('hallOwnNone') }}</p>
    }
    <p class="sr-only" role="status">{{ said() }}</p>
    <button type="button" class="button primary to-loom" (click)="studio.emit()">
      {{ t('studioOpen') }}<ui-icon kind="arrow" />
    </button>
  </section>`,
  styleUrl: './weaver-hall.css',
})
export class WeaverHall {
  protected readonly i = inject(LocaleService);
  protected readonly scores = inject(WeaverScores);
  /** The level the hall was opened from. */
  readonly current = input.required<number>();
  readonly back = output<void>();
  readonly studio = output<void>();
  protected readonly said = signal('');
  protected readonly flags = FLAGS;

  protected t(key: WeaverMessageKey, values: Record<string, string | number> = {}) {
    return weaverText(this.i.locale(), key, values);
  }
  protected title(stage: number) {
    return `weaver${stage}` as MessageKey;
  }
  protected row(design: Design) {
    return rowOf(designBeads(design));
  }
  protected names(design: Design) {
    return designBeads(design)
      .map((bead) => this.t(bead))
      .join(', ');
  }
  protected takeDown(index: number) {
    this.scores.takeDown(index);
    this.said.set(this.scores.own().length ? '' : this.t('hallOwnNone'));
  }
}
