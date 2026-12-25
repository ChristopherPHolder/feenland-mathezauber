import { Component, input } from '@angular/core';

/**
 * The look timer under the bars, over the sky: a glowing fuse that burns down from right to left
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
      top: 6px;
      left: 50%;
      width: min(56%, 620px);
      translate: -50% 0;
      z-index: 3;
      height: 20px;
      overflow: hidden;
      pointer-events: none;
    }
    :host::before {
      content: '';
      position: absolute;
      inset: 5px 0 auto;
      height: 10px;
      border-radius: 5px;
      background: #0c0820a6;
      box-shadow: inset 0 0 0 1px #ffffff40;
    }
    .burn {
      position: absolute;
      inset: 5px 0 auto;
      height: 10px;
      border-radius: 5px;
      background: linear-gradient(90deg, #ffd45c, #ff9ccf);
      box-shadow: 0 0 8px #ffd45c99;
      animation: burn linear forwards;
    }
    .spark {
      position: absolute;
      top: -6px;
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
