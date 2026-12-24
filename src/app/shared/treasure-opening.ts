import { NgOptimizedImage } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Icon } from '@feenland/ui';
import { LocaleService } from '../core/locale';
import { MotionPreference } from '../core/motion';
import { ThreeStage } from './three/three-stage';

/** The picture in 24 × 16 pixels, blurred over its place until the real one (550 kB) is there. */
const PREVIEW =
  'data:image/webp;base64,UklGRtYAAABXRUJQVlA4IMoAAABwBQCdASoYABAAPu1iqU2ppaOiMAgBMB2JbACdMoMYLIBz2NygfCeRIYt/8iRH1fGvMbgAAP7kXpSbJmRmpm9QefSaX2SEUnVQHhMDcagnsPMhr1LlvMecKgvXid8KfbN7fyiI3EVDR69JSTn4k60Dy3D1HjwCzkv2QKOm6frTEIC2DbPMtZHbOnssChj9xSsCcbIfPdi3K/78h+kgt8+IbY4RvfB4mg4wopvu6lig1klFoom7+fn0kzLde3VtfqruzOg77G/QAAAA';

@Component({
  selector: 'app-treasure-opening',
  imports: [ThreeStage, Icon, NgOptimizedImage],
  template: `
    <div class="heading"><ng-content select="header" /></div>
    <div class="stage">
      <div class="art">
        <img ngSrc="/images/treasure-dragons.webp" fill priority alt="" [placeholder]="preview" />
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
  protected readonly preview = PREVIEW;
  protected readonly locale = inject(LocaleService);
  protected readonly motion = inject(MotionPreference);
  protected readonly paused = signal(false);
  protected readonly load = () => import('./three/treasure-world').then((m) => m.TreasureWorld);
}
