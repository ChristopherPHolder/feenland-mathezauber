import { Component, computed, input } from '@angular/core';
import type { XrayFrame } from './xray-frame';
import { FLOOR, toScreen, type XrayLayout } from './xray-layout';
import { ROOM } from './xray-looks';
import { roomDark, wallLight } from './xray-sleepy';

let scenes = 0;

/** The clinic without WebGL: the same room, drawn flat. The patient is drawn over it. */
@Component({
  selector: 'app-xray-scene',
  template: `
    @let at = layout();
    @let to = room();
    <svg [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height" aria-hidden="true">
      <rect [attr.width]="at.width" [attr.height]="at.height" [attr.fill]="look.wall" />
      <rect
        [attr.y]="to.rail"
        [attr.width]="at.width"
        [attr.height]="at.height"
        [attr.fill]="look.low"
      />
      <rect
        [attr.y]="to.floor"
        [attr.width]="at.width"
        [attr.height]="at.height"
        [attr.fill]="look.floor"
      />
      <g [attr.transform]="to.window">
        <rect x="-14" y="-12" width="28" height="26" rx="2" fill="#fffdf6" />
        <rect x="-12" y="-10" width="24" height="22" fill="#9ed8f2" />
        <circle cx="6" cy="-4" r="3.400" fill="#ffe36b" />
        <path d="M-12 12v-5q6-6 12 0t12-1v6z" fill="#8fd08a" />
        <path d="M0-10V12M-12 1H12" stroke="#fffdf6" stroke-width="1.600" />
      </g>
      <g [attr.transform]="to.shelf">
        <rect x="-13" y="6" width="26" height="2.400" rx="1" [attr.fill]="look.wood" />
        <rect x="-9" y="-4" width="6" height="10" rx="1.500" fill="#e2574c" />
        <rect x="-1" y="-1" width="6" height="7" rx="1.500" fill="#ffc93d" />
        <circle cx="9" cy="2.400" r="3.600" fill="#fff" />
      </g>
      <ellipse
        [attr.cx]="to.x"
        [attr.cy]="to.y + 3 * at.scale"
        [attr.rx]="52 * at.scale"
        [attr.ry]="6 * at.scale"
        [attr.fill]="look.ring"
      />
      <ellipse
        [attr.cx]="to.x"
        [attr.cy]="to.y + at.scale"
        [attr.rx]="50 * at.scale"
        [attr.ry]="5 * at.scale"
        [attr.fill]="look.podium"
      />
      @if (evening(); as evening) {
        <defs>
          <radialGradient
            [attr.id]="id"
            gradientUnits="userSpaceOnUse"
            [attr.cx]="evening.x"
            [attr.cy]="evening.y"
            [attr.r]="evening.r"
          >
            <stop offset="0" stop-color="#ffe38a" stop-opacity="0.35" />
            <stop offset="0.45" stop-color="#123244" stop-opacity="0" />
            <stop offset="1" stop-color="#123244" [attr.stop-opacity]="evening.dark" />
          </radialGradient>
        </defs>
        <rect [attr.width]="at.width" [attr.height]="at.height" [attr.fill]="'url(#' + id + ')'" />
      }
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  `,
})
export class XrayScene {
  readonly layout = input.required<XrayLayout>();
  /** With it the room gets darker round the light of the tired doctor. */
  readonly frame = input<XrayFrame | null>(null);
  protected readonly id = `xray-evening-${++scenes}`;
  protected readonly evening = computed(() => {
    const frame = this.frame();
    if (!frame?.sleepy) return null;
    const at = this.layout();
    const [x, y] = toScreen(at, frame.light.at);
    return {
      x,
      y,
      r: Math.hypot(at.width, at.height) * wallLight(frame.sleepy),
      dark: roomDark(frame.sleepy) * 0.9,
    };
  });
  protected readonly look = ROOM;
  protected readonly room = computed(() => {
    const { width, height, left, top, scale } = this.layout();
    const [x, y] = [left + 60 * scale, top + FLOOR * scale];
    const size = Math.min(width, height * 1.4) / 110;
    return {
      x,
      y,
      floor: Math.min(height, y - 10 * scale),
      rail: Math.min(height, y - 34 * scale),
      window: `translate(${width * 0.16} ${height * 0.3}) scale(${size})`,
      shelf: `translate(${width * 0.86} ${height * 0.3}) scale(${size})`,
    };
  });
}
