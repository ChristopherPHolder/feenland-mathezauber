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
    <img ngSrc="/images/treasure-dragons.webp" fill priority alt="" />
    <app-three-stage #stage [world]="load" [state]="paused()" />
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
  `,
  styles: `
    :host {
      display: block;
      position: relative;
      isolation: isolate;
      aspect-ratio: 3/2;
      overflow: hidden;
      background: #082983;
    }
    app-three-stage {
      height: 100%;
    }
    button {
      position: absolute;
      right: 12px;
      bottom: 12px;
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border: 2px solid white;
      border-radius: 50%;
      background: var(--ink);
      color: white;
      cursor: pointer;
    }
    button:focus-visible {
      outline: 3px solid white;
      outline-offset: 2px;
      box-shadow: 0 0 0 7px var(--ink);
    }
    span {
      width: 14px;
      height: 16px;
      border-inline: 5px solid currentColor;
    }
    @media (prefers-reduced-motion: reduce) {
      button {
        display: none;
      }
    }
  `,
})
export class TreasureOpening {
  protected readonly locale = inject(LocaleService);
  protected readonly motion = inject(MotionPreference);
  protected readonly paused = signal(false);
  protected readonly load = () => import('./three/treasure-world').then((m) => m.TreasureWorld);
}
