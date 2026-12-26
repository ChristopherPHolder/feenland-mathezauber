import { Component, input } from '@angular/core';
import type { Tower } from './glass-shapes';
import { TowerSketch } from './tower-sketch';

/**
 * The workshop drawn flat, for devices without 3D and for the tests: a plum wall where the
 * window being glazed hangs (the board sits in front of it), a wooden floor that catches the
 * coloured sunlight once a window is fired, the kiln glowing with its heat, Iris by the bench,
 * and for towers the crystal tower on its turntable.
 */
@Component({
  selector: 'app-glass-scene',
  imports: [TowerSketch],
  host: { 'aria-hidden': 'true', '[class.is-fired]': 'fired()', '[attr.data-mode]': 'mode()' },
  template: `<div class="wall"></div>
    <div class="floor"><span class="light"></span></div>
    <svg class="kiln" viewBox="0 0 70 70">
      <path class="kiln-body" d="M4 70V36a31 31 0 0 1 62 0v34z" />
      <path class="kiln-mouth" d="M18 70V46a17 17 0 0 1 34 0v24z" />
      @if (kiln() !== 0) {
        <g class="fire" [style.scale]="0.3 + 0.7 * (kiln() ?? 0.8)">
          <path
            fill="#ff7a1f"
            d="M22 70c-3-12 5-15 5-24 6 4 6 10 7 13 3-3 5-8 4-15 8 8 12 17 8 26z"
          />
          <path fill="#fff0a0" d="M29 70c-2-7 4-9 6-15 5 6 6 11 3 15z" />
        </g>
      }
    </svg>
    <svg class="iris" viewBox="0 0 60 70">
      <ellipse class="wing" cx="18" cy="26" rx="12" ry="20" transform="rotate(-24 18 26)" />
      <ellipse class="wing" cx="42" cy="26" rx="12" ry="20" transform="rotate(24 42 26)" />
      <path class="dress" d="M20 66 30 30l10 36z" />
      <circle class="head" cx="30" cy="22" r="9" />
      <path class="hair" d="M21 20a9 9 0 0 1 18 0c-4-4-13-4-18 0z" />
    </svg>
    @if (mode() === 'tower' && tower(); as tower) {
      <app-tower-sketch
        class="tower"
        [tower]="tower"
        [turn]="turn()"
        [own]="own()"
        [boxed]="boxed()"
        [glow]="fired()"
      />
    }`,
  styles: `
    :host {
      position: relative;
      display: block;
      height: 100%;
      overflow: hidden;
      border-radius: inherit;
      background: #4a3a78;
    }
    .wall {
      position: absolute;
      inset: 0 0 26%;
      background:
        linear-gradient(115deg, transparent 12%, #ffd98a2e 14% 24%, transparent 26%),
        linear-gradient(115deg, transparent 66%, #8fd0ff2e 68% 78%, transparent 80%),
        radial-gradient(ellipse at 50% 45%, #8a75c8, transparent 62%),
        linear-gradient(#4a3a78, #65529f);
    }
    :host([data-mode='tower']) .wall {
      bottom: 34%;
    }
    .floor {
      position: absolute;
      inset: 74% 0 0;
      background: repeating-linear-gradient(#a8713f 0 22px, #73482a 22px 24px);
    }
    :host([data-mode='tower']) .floor {
      top: 66%;
    }
    .light {
      position: absolute;
      left: 22%;
      right: 22%;
      top: 8%;
      bottom: 10%;
      border-radius: 50%;
      background: conic-gradient(#e0445f, #f2a227, #f5d33b, #47b25a, #3d9be0, #9160d8, #e0445f);
      filter: blur(14px);
      opacity: 0;
      transition: opacity 0.8s ease;
    }
    :host(.is-fired[data-mode='window']) .light {
      opacity: 0.55;
    }
    .kiln {
      position: absolute;
      right: 3%;
      bottom: 6%;
      width: min(18%, 90px);
    }
    .kiln-body {
      fill: #b5523b;
    }
    .kiln-mouth {
      fill: #5a2a20;
    }
    .fire {
      transform-origin: 35px 70px;
    }
    .iris {
      position: absolute;
      left: 3%;
      bottom: 6%;
      width: min(14%, 70px);
    }
    .wing {
      fill: #d9f3ff;
      opacity: 0.85;
    }
    .dress {
      fill: #9fd8ff;
    }
    .head {
      fill: #ffd9c2;
    }
    .hair {
      fill: #f2c14e;
    }
    .tower {
      position: absolute;
      left: 18%;
      right: 18%;
      top: calc(10% + var(--inset, 0px));
      bottom: 12%;
    }
  `,
})
export class GlassScene {
  readonly mode = input<'window' | 'tower'>('window');
  readonly tower = input<Tower | null>(null);
  readonly turn = input(0);
  /** Squares of a right tower that are the child's own idea, in gold. */
  readonly own = input<readonly number[]>([]);
  /** The tower a glass box stands round, as it was before the box is full. */
  readonly boxed = input<Tower | null>(null);
  readonly fired = input(false);
  /** Share of the kiln's heat left, or null with no timer. */
  readonly kiln = input<number | null>(null);
}
