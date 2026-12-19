import { Component, computed, input } from '@angular/core';
import { WallTrollFace } from './wall-troll-face';

/** From here on the troll is close: the track turns red and pulses. */
export const TROLL_DANGER = 0.7;

/**
 * A big, flat track over the castle that shows at a glance how close the troll is: he walks
 * from the left end towards the wall at the right, the path behind him fills from green to
 * red, and he naps with a Zzz while the fairy dust works. In 3D he is only a few pixels tall
 * on a phone, far down the road. The page's progress bar already tells screen readers, so
 * this picture stays hidden from them.
 */
@Component({
  selector: 'app-wall-troll-track',
  imports: [WallTrollFace],
  template: `
    <span class="lane">
      <span class="trail"></span>
      <span class="walker">
        <app-wall-troll-face class="troll" [asleep]="asleep()" />
        @if (asleep()) {
          <span class="zzz">💤</span>
        }
      </span>
    </span>
    <span class="goal">🧱</span>
  `,
  host: {
    'aria-hidden': 'true',
    '[class.is-danger]': 'danger()',
    '[class.is-asleep]': 'asleep()',
    '[class.is-bump]': 'bump()',
    '[style.--progress]': 'shown()',
  },
  styles: `
    :host {
      --size: 34px;
      position: absolute;
      top: 10px;
      left: 50%;
      translate: -50% 0;
      z-index: 1;
      display: flex;
      align-items: center;
      gap: 6px;
      width: min(78%, 420px);
      padding: 4px 8px 4px 6px;
      border: 3px solid #ffffff;
      border-radius: 999px;
      background: #ffffffd9;
      box-shadow: 0 4px 12px #1d2b5333;
      pointer-events: none;
      transition:
        border-color 0.3s,
        background-color 0.3s;
    }
    .lane {
      position: relative;
      flex: 1;
      height: var(--size);
    }
    .lane::before {
      content: '';
      position: absolute;
      inset: calc(50% - 5px) 0;
      border-radius: 999px;
      background: #d9e4d2;
    }
    .trail {
      position: absolute;
      top: calc(50% - 5px);
      left: 0;
      height: 10px;
      width: calc(var(--progress) * (100% - var(--size)) + var(--size) / 2);
      border-radius: 999px;
      background: linear-gradient(90deg, #5cb85c, #f0ad4e 60%, #d9363e);
      background-size: calc(100% / max(var(--progress), 0.05)) 100%;
      transition: width 0.12s linear;
    }
    .walker {
      position: absolute;
      top: 0;
      left: calc(var(--progress) * (100% - var(--size)));
      width: var(--size);
      height: var(--size);
      display: grid;
      place-items: center;
      font-size: calc(var(--size) * 0.82);
      line-height: 1;
      transition: left 0.12s linear;
    }
    :host(.is-bump) .walker,
    :host(.is-bump) .trail {
      transition-duration: 0.6s;
      transition-timing-function: ease-out;
    }
    .troll {
      display: block;
      font-size: calc(var(--size) * 0.66);
      transform-origin: 50% 90%;
      animation: plod 0.5s ease-in-out infinite alternate;
    }
    .zzz {
      position: absolute;
      top: -14px;
      right: -12px;
      font-size: 18px;
      animation: drift 1.6s ease-in-out infinite;
    }
    .goal {
      font-size: calc(var(--size) * 0.82);
      line-height: 1;
    }
    :host(.is-danger) {
      border-color: #d9363e;
      background: #fff1f1e6;
      animation: alarm 0.7s ease-in-out infinite alternate;
    }
    :host(.is-asleep) {
      border-color: #a58ad8;
      background: #f4efffe6;
      animation: none;
    }
    :host(.is-asleep) .troll {
      animation: none;
      rotate: -14deg;
      filter: saturate(0.6);
    }
    :host(.is-bump) .goal {
      animation: knock 0.35s ease-in-out 2;
    }
    @keyframes plod {
      from {
        rotate: -7deg;
      }
      to {
        rotate: 7deg;
      }
    }
    @keyframes drift {
      0%,
      100% {
        translate: 0 0;
        opacity: 0.6;
      }
      50% {
        translate: 3px -5px;
        opacity: 1;
      }
    }
    @keyframes alarm {
      to {
        box-shadow: 0 0 0 6px #d9363e40;
      }
    }
    @keyframes knock {
      50% {
        translate: 4px 0;
        rotate: 8deg;
      }
    }
    @media (min-width: 700px) {
      :host {
        --size: 44px;
        top: 14px;
      }
    }
    :host-context(.calm-motion),
    :host-context(.calm-motion) .troll,
    :host-context(.calm-motion) .zzz,
    :host-context(.calm-motion) .goal {
      animation: none;
    }
    @media (prefers-reduced-motion: reduce) {
      .troll,
      .zzz,
      :host(.is-danger),
      :host(.is-bump) .goal {
        animation: none;
      }
    }
  `,
})
export class WallTrollTrack {
  /** How far down the road the troll is, 0 at the start and 1 at the wall. */
  readonly progress = input.required<number>();
  readonly asleep = input(false);
  /** He just head-butted the wall and staggers back to the start: the walker slides back. */
  readonly bump = input(false);
  readonly built = input(false);

  protected readonly shown = computed(() => Math.min(1, Math.max(0, this.progress())));
  protected readonly danger = computed(
    () => this.shown() >= TROLL_DANGER && !this.asleep() && !this.built(),
  );
}
