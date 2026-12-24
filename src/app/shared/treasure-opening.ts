import { NgOptimizedImage } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Icon } from '@feenland/ui';
import { LocaleService } from '../core/locale';
import { MotionPreference } from '../core/motion';
import { ThreeStage } from './three/three-stage';

@Component({
  selector: 'app-treasure-opening',
  imports: [ThreeStage, Icon, NgOptimizedImage],
  template: `
    <div class="heading"><ng-content select="header" /></div>
    <div class="stage">
      <div class="art">
        <img ngSrc="/images/treasure-dragons.webp" fill priority alt="" />
        <app-three-stage #stage [world]="load" [state]="paused()" [hold]="0" />
      </div>
      @if (stage.ready() && !motion.calm()) {
        <button
          type="button"
          (click)="paused.set(!paused())"
          [attr.aria-label]="locale.t(paused() ? 'resume' : 'pause')"
        >
          @if (paused()) {
            <ui-icon kind="play" />
          } @else {
            <span aria-hidden="true"></span>
          }
        </button>
      }
    </div>
    <div class="actions"><ng-content /></div>
  `,
  styleUrl: './treasure-opening.css',
})
export class TreasureOpening {
  protected readonly locale = inject(LocaleService);
  protected readonly motion = inject(MotionPreference);
  protected readonly paused = signal(false);
  protected readonly load = () => import('./three/treasure-world').then((m) => m.TreasureWorld);
}
