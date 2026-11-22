import { Component, input } from '@angular/core';

/**
 * The look timer across the top of the sky: a glowing fuse that burns down from right to left
 * while the sparks glow, with a bright spark at its burning end. It shows the look time in every
 * motion setting, because it is information, not decoration. The game restarts it for each burst
 * by creating it again.
 */
@Component({
  selector: 'app-firework-fuse',
  template: `<span class="burn" [style.animation-duration]="seconds() + 's'"
    ><span class="spark"></span
  ></span>`,
  styles: `
    :host {
      position: absolute;
      top: 2px;
      left: 22px;
      right: 22px;
      z-index: 3;
      height: 20px;
      overflow: hidden;
      pointer-events: none;
    }
    :host::before {
      content: '';
      position: absolute;
      inset: 5px 0 auto;
      height: 8px;
      border-radius: 4px;
      background: #ffffff1f;
    }
    .burn {
      position: absolute;
      inset: 5px 0 auto;
      height: 8px;
      border-radius: 4px;
      background: linear-gradient(90deg, #ffd45c, #ff9ccf);
      box-shadow: 0 0 8px #ffd45c99;
      animation: burn linear forwards;
    }
    .spark {
      position: absolute;
      top: -7px;
      right: -11px;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: radial-gradient(circle, #fff 0 25%, #ffe9a8 45%, #ffd45c00 72%);
    }
    @keyframes burn {
      to {
        translate: -100% 0;
      }
    }
  `,
  host: { 'aria-hidden': 'true' },
})
export class FireworkFuse {
  /** How long the burst holds, in seconds. */
  readonly seconds = input.required<number>();
}
