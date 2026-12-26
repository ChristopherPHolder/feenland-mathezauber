import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import type { MessageKey } from '../../core/messages';
import { ThreeStage, type WorldLoader } from '../../shared/three/three-stage';
import { PARK_ART } from './fair-art';
import { FairArt } from './fair-art-view';
import { fairText, type FairMessageKey } from './fair-messages';
import { FairPanorama } from './fair-panorama';
import type { ParkState } from './fair-park-world';
import { FairScores, PARK_ORDER } from './fair-scores';
import { fairStages } from './fair-stages';

/**
 * The child's own fair by night: every finished level has switched one part on, and its rides
 * turn. The parts under the picture lead to their levels.
 */
@Component({
  selector: 'app-fair-park',
  imports: [FairArt, FairPanorama, Icon, RouterLink, ThreeStage],
  template: `<section class="park" aria-labelledby="park-title">
    <div class="head">
      <button type="button" class="back button secondary" (click)="back.emit()">
        <ui-icon kind="back" />{{ t('back') }}
      </button>
      <h2 id="park-title">{{ t('parkTitle') }}</h2>
    </div>
    <div class="view">
      <app-three-stage class="scene" [world]="loadWorld" [state]="state()">
        <app-fair-panorama class="flat" [lit]="scores.lit()" />
      </app-three-stage>
    </div>
    <p class="note">{{ note() }}</p>
    <ul class="parts">
      @for (part of parts(); track part.id) {
        <li>
          <a
            [routerLink]="part.route"
            [class.lit]="part.lit"
            (click)="part.stage === current() && back.emit()"
          >
            <app-fair-art [art]="part.art" />
            <span class="number" aria-hidden="true">{{ part.position }}</span>
            <span class="sr-only">{{ part.label }}</span>
          </a>
        </li>
      }
    </ul>
  </section>`,
  styleUrl: './fair-park.css',
})
export class FairPark {
  private readonly i = inject(LocaleService);
  protected readonly scores = inject(FairScores);
  /** The level the fair was opened from. */
  readonly current = input.required<number>();
  readonly back = output<void>();

  protected readonly state = computed<ParkState>(() => ({ lit: this.scores.lit() }));
  protected readonly loadWorld: WorldLoader<ParkState> = () =>
    import('./fair-park-world').then((m) => m.FairParkWorld);

  protected readonly note = computed(() => {
    const n = this.scores.lit().length;
    if (!n) return this.t('parkNone');
    return n === PARK_ORDER.length
      ? this.t('parkAll')
      : this.t('parkProgress', { n, total: PARK_ORDER.length });
  });
  protected readonly parts = computed(() =>
    PARK_ORDER.map((id, index) => {
      const { stage } = fairStages[index];
      const lit = this.scores.lit().includes(id);
      const name = this.t(lit ? 'partLit' : 'partDark', { part: this.t(id) });
      return {
        id,
        lit,
        stage,
        position: index + 1,
        route: ['/adventure', `fair-${stage}`],
        art: PARK_ART[id],
        label: `${name} · ${this.i.t(`fair${stage}` as MessageKey)}`,
      };
    }),
  );

  protected t(key: FairMessageKey, values: Record<string, string | number> = {}) {
    return fairText(this.i.locale(), key, values);
  }
}
