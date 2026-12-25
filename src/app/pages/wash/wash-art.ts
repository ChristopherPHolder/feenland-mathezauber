import { Component, computed, input } from '@angular/core';
import type { Hue } from './wash-lines';
import {
  FEET,
  INK,
  NUMBER_AT,
  patternPatches,
  SCARF,
  SOCK_BOX,
  SOCK_PATH,
  sockPatches,
  WILMA,
} from './wash-looks';

const BOX = `${SOCK_BOX.x} ${SOCK_BOX.y} ${SOCK_BOX.width} ${SOCK_BOX.height}`;
let clips = 0;

/** A sock, with its number or in one of Wilma's patterns. Decoration: the words name it. */
@Component({
  selector: 'app-wash-sock',
  template: `<svg [attr.viewBox]="box" aria-hidden="true">
    <clipPath [attr.id]="clip"><path [attr.d]="outline" /></clipPath>
    <g [attr.clip-path]="'url(#' + clip + ')'">
      @for (patch of patches(); track $index) {
        <path [attr.d]="patch.d" [attr.fill]="patch.fill" />
      }
    </g>
    <path
      [attr.d]="outline"
      fill="none"
      [attr.stroke]="ink"
      stroke-width="4"
      stroke-linejoin="round"
    />
    @if (number(); as n) {
      <text
        [attr.x]="at.x"
        [attr.y]="at.y"
        [attr.fill]="ink"
        [attr.font-size]="n > 99 ? 29 : 40"
        text-anchor="middle"
        dominant-baseline="central"
      >
        {{ n }}
      </text>
    }
  </svg>`,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      overflow: visible;
    }
    text {
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class WashSock {
  readonly hue = input<Hue>(0);
  readonly number = input<number>();
  /** The number of a level: then it is one of Wilma's own. */
  readonly pattern = input<number>();

  protected readonly box = BOX;
  protected readonly outline = SOCK_PATH;
  protected readonly ink = INK;
  protected readonly at = NUMBER_AT;
  protected readonly clip = `wash-sock-${++clips}`;
  protected readonly patches = computed(() => {
    const pattern = this.pattern();
    return pattern ? patternPatches(pattern) : sockPatches(this.hue());
  });
}

/** Wilma the spider, barefoot or in her new socks. Decoration: the words name her. */
@Component({
  selector: 'app-wash-wilma',
  template: `<svg viewBox="-104 -62 208 152" aria-hidden="true">
    @if (pattern(); as pattern) {
      <defs>
        <g [attr.id]="clip + 'sock'">
          <clipPath [attr.id]="clip"><path [attr.d]="outline" /></clipPath>
          <g [attr.clip-path]="'url(#' + clip + ')'">
            @for (patch of patches(); track $index) {
              <path [attr.d]="patch.d" [attr.fill]="patch.fill" />
            }
          </g>
          <path [attr.d]="outline" fill="none" [attr.stroke]="ink" stroke-width="8" />
        </g>
      </defs>
    }
    @for (leg of legs; track $index) {
      <g class="leg" [style.--n]="$index">
        <path
          [attr.d]="leg.path"
          fill="none"
          [attr.stroke]="dark"
          stroke-width="6"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        @if (pattern()) {
          <use [attr.href]="'#' + clip + 'sock'" [attr.transform]="leg.foot" />
        } @else {
          <circle [attr.cx]="leg.x" [attr.cy]="leg.y" r="6" [attr.fill]="dark" />
        }
      </g>
    }
    <ellipse cy="4" rx="35" ry="32" [attr.fill]="body" [attr.stroke]="ink" stroke-width="3" />
    <path
      d="M-36-4Q-33-40 0-41T36-4Q18-20 0-20T-36-4z"
      [attr.fill]="scarf"
      [attr.stroke]="ink"
      stroke-width="3"
      stroke-linejoin="round"
    />
    <path
      d="M-4-42q-20-18-24-6t22 10M4-42q20-18 24-6T6-38"
      [attr.fill]="scarf"
      [attr.stroke]="ink"
      stroke-width="3"
    />
    <g fill="#fff">
      <circle cx="-19" cy="-29" r="3" />
      <circle cx="0" cy="-32" r="3" />
      <circle cx="19" cy="-29" r="3" />
      <circle cx="-12" cy="2" r="10.500" />
      <circle cx="12" cy="2" r="10.500" />
    </g>
    <circle cx="-10" cy="3" r="5.500" [attr.fill]="ink" />
    <circle cx="10" cy="3" r="5.500" [attr.fill]="ink" />
    <circle cx="-8" cy="1" r="1.800" fill="#fff" />
    <circle cx="12" cy="1" r="1.800" fill="#fff" />
    <circle cx="-23" cy="17" r="4.500" fill="#ff9dbd" />
    <circle cx="23" cy="17" r="4.500" fill="#ff9dbd" />
    <path
      d="M-10 18q10 10 20 0"
      fill="none"
      [attr.stroke]="ink"
      stroke-width="3.500"
      stroke-linecap="round"
    />
  </svg>`,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      overflow: visible;
    }
  `,
})
export class WashWilma {
  /** The number of a level: she wears its socks. */
  readonly pattern = input<number>();
  protected readonly patches = computed(() => patternPatches(this.pattern()!));
  protected readonly outline = SOCK_PATH;
  protected readonly clip = `wash-wilma-${++clips}`;
  protected readonly ink = INK;
  protected readonly body = WILMA;
  protected readonly dark = '#4e3478';
  protected readonly scarf = SCARF;
  protected readonly legs = FEET.map(([x, y]) => {
    const side = Math.sign(x);
    const far = Math.abs(x);
    const from = [side * (18 + far * 0.12), 6 + (54 - far * 0.5) * 0.3];
    const knee = [side * (far * 0.72 + 12), y - 34 - far * 0.18];
    return {
      x,
      y,
      path: `M${from.join(' ')}L${knee.join(' ')}L${x} ${y}`,
      // Its opening at the end of the leg, the toe outwards.
      foot: `translate(${x} ${y - 5}) scale(${side * 0.27} 0.27)`,
    };
  });
}
