import { Component, computed, input } from '@angular/core';
import type { FireworkPhase } from './firework-frame';
import { Box, HUES, Pattern, Point } from './firework-levels';
import { burstLight, CHANGE, cloudUp, COVER, groupShown } from './firework-story';

/** Margin around the pattern inside the burst area, in spark units. */
const MARGIN = 0.9;
const STAR = 'M0-.42L.12-.13.4-.13.18.05.26.34 0 .17-.26.34-.18.05-.4-.13-.12-.13Z';

/**
 * One firework drawn flat, in the flat sky and in the "how to play" film: the sparks with their
 * frames and outlines, and the cloud where a firework has one. It keeps the game's timing: the
 * burst glows up, holds for the look and dims away.
 */
@Component({
  selector: 'app-firework-burst',
  host: {
    'aria-hidden': 'true',
    '[attr.data-phase]': 'phase()',
    '[style.--hue]': 'hue()',
    '[style.--change]': 'change + "s"',
    '[style.--cover]': 'cover + "s"',
  },
  template: `
    <svg [attr.viewBox]="viewBox()" preserveAspectRatio="xMidYMid meet">
      <g class="picture">
        @for (box of pattern().frames; track $index) {
          <rect
            class="frame"
            [attr.x]="-box.w / 2"
            [attr.y]="-box.h / 2"
            [attr.width]="box.w"
            [attr.height]="box.h"
            rx="0.35"
            [attr.transform]="boxTransform(box)"
          />
        }
        @for (point of pattern().empty; track $index) {
          <circle class="empty" r="0.26" [attr.transform]="at(point)" />
        }
        @for (spark of pattern().sparks; track $index) {
          <g
            class="light"
            [style.opacity]="light(spark.burst)"
            [class.is-pale]="pattern().pale && spark.burst === 1"
          >
            @if (pattern().shapes[spark.burst] === 'star') {
              <path class="spark star" [attr.d]="star" [attr.transform]="at(spark)" />
            } @else {
              <circle class="spark round" r="0.3" [attr.transform]="at(spark)" />
            }
          </g>
        }
        @if (outlines()) {
          @for (box of pattern().groups; track $index) {
            @if (shown($index)) {
              <rect
                class="group"
                [style.--i]="$index"
                [attr.x]="-box.w / 2"
                [attr.y]="-box.h / 2"
                [attr.width]="box.w"
                [attr.height]="box.h"
                rx="0.4"
                [attr.transform]="boxTransform(box)"
              />
            }
          }
        }
      </g>
      @if (pattern().cloud; as cloud) {
        @if (phase() === 'change') {
          @for (drop of pattern().drops; track $index) {
            <g class="drop" [style.--from]="cloud.y - drop.y" [attr.data-way]="pattern().story">
              <circle class="spark round" r="0.3" [attr.transform]="at(drop)" />
            </g>
          }
        }
        <g class="cloud" [class.is-up]="cloudy()">
          <path
            [attr.transform]="cloudTransform(cloud)"
            d="M14 59C-5 60-5 35 6 31C-1 12 18 0 32 7C40-7 62-7 70 6C84-2 101 11 94 29C107 35 104 60 86 59Z"
          />
          <text [attr.x]="cloud.x" [attr.y]="-cloud.y + 0.75" [class.is-asking]="asking()">?</text>
        </g>
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .picture {
      opacity: 0;
      transition: opacity 0.3s ease-out;
    }
    :host([data-phase='look']) .picture,
    :host([data-phase='change']) .picture,
    :host([data-phase='bloom']) .picture {
      opacity: 1;
    }
    @starting-style {
      :host([data-phase='look']) .picture {
        opacity: 0;
      }
    }
    :host([data-phase='fade']) .picture {
      opacity: 0;
      transition: opacity 0.7s ease-in-out;
    }
    :host([data-phase='fizzle']) .picture {
      opacity: 0.35;
      transition: opacity 1.2s ease-out;
    }
    :host([data-phase='change']) .light {
      transition: opacity var(--cover) ease-in;
    }
    .spark {
      fill: var(--hue);
      filter: drop-shadow(0 0 0.12px #fff) drop-shadow(0 0 0.25px var(--hue));
    }
    .is-pale .spark {
      fill: #b5abdc;
      filter: none;
    }
    .round {
      stroke: #fffbe8;
      stroke-width: 0.06;
    }
    .star {
      stroke: #fffbe8;
      stroke-width: 0.04;
    }
    .frame {
      fill: #ffffff0d;
      stroke: #ffffff73;
      stroke-width: 0.06;
    }
    .empty {
      fill: none;
      stroke: var(--hue);
      stroke-width: 0.07;
      opacity: 0.65;
    }
    .group {
      fill: none;
      stroke: #fff6c8;
      stroke-width: 0.1;
      stroke-dasharray: 0.3 0.18;
    }
    :host([data-phase='fizzle']) .spark {
      fill: #b7a98a;
    }
    .cloud {
      opacity: 0;
      transition: opacity 0.4s ease-in-out;
    }
    .cloud.is-up {
      opacity: 1;
    }
    .cloud path {
      fill: #cdc4ea;
      stroke: #8e82bd;
      stroke-width: 1.4;
      vector-effect: none;
    }
    .cloud text {
      fill: #3b2f6b;
      font: 600 2.2px var(--font-sans);
      text-anchor: middle;
      opacity: 0;
      transition: opacity 0.3s;
    }
    .cloud text.is-asking {
      opacity: 1;
    }
    .drop {
      opacity: 0;
      animation: drop-shown var(--change) linear both;
    }
    @keyframes drop-shown {
      0%,
      18% {
        opacity: 0;
      }
      28%,
      80% {
        opacity: 1;
      }
      93%,
      100% {
        opacity: 0;
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      :host([data-phase='fade']) .picture {
        transform: translateY(0.2px);
        transition:
          opacity 0.7s ease-in-out,
          transform 0.7s ease-in;
      }
      :host([data-phase='bloom']) .picture {
        transform: scale(1.08);
        transition:
          opacity 0.3s,
          transform 0.5s cubic-bezier(0.3, 1.5, 0.5, 1);
      }
      :host([data-phase='fizzle']) .picture {
        transform: translateY(0.7px);
        transition:
          opacity 1.2s ease-out,
          transform 1.4s ease-in;
      }
      .group {
        animation: outline-in 0.4s ease-out both;
        animation-delay: calc(var(--i) * 0.3s);
      }
      .drop[data-way='out'] {
        animation-name: drop-shown, fall-out;
      }
      .drop[data-way='in'] {
        animation-name: drop-shown, fly-in;
      }
    }
    @keyframes outline-in {
      from {
        opacity: 0;
      }
    }
    @keyframes fall-out {
      0%,
      18% {
        transform: translateY(calc(var(--from) * -1px));
        animation-timing-function: ease-out;
      }
      45%,
      100% {
        transform: none;
      }
    }
    @keyframes fly-in {
      0%,
      66% {
        transform: none;
        animation-timing-function: ease-in;
      }
      93%,
      100% {
        transform: translateY(calc(var(--from) * -1px));
      }
    }
    :host-context(.calm-motion) .group {
      animation: none;
    }
    :host-context(.calm-motion) .drop[data-way] {
      animation-name: drop-shown;
    }
    :host-context(.calm-motion) .picture {
      transform: none !important;
    }
  `,
})
export class FireworkBurst {
  readonly pattern = input.required<Pattern>();
  readonly phase = input.required<FireworkPhase>();
  readonly step = input<0 | 1>(0);
  readonly outlines = input(false);

  protected readonly star = STAR;
  protected readonly change = CHANGE;
  protected readonly cover = COVER;
  protected readonly hue = computed(() => HUES[this.pattern().hue]);
  protected readonly cloudy = computed(() => cloudUp(this.pattern(), this.phase()));
  /** The question stands on the cloud while a number of sparks is behind it. */
  protected readonly asking = computed(() => this.cloudy() && this.phase() !== 'change');
  protected readonly viewBox = computed(() => {
    const box = bounds(this.pattern());
    return `${box.left} ${-box.top} ${box.right - box.left} ${box.top - box.bottom}`;
  });

  protected light(burst: number) {
    return burstLight(this.pattern(), burst, this.phase(), this.step());
  }
  protected shown(index: number) {
    return groupShown(this.pattern(), index, this.phase(), this.step());
  }
  protected boxTransform(box: Box) {
    return `translate(${box.x} ${-box.y}) rotate(${(-box.angle * 180) / Math.PI})`;
  }
  protected cloudTransform(box: Box) {
    return `translate(${box.x - box.w / 2} ${-box.y - box.h / 2}) scale(${box.w / 100} ${box.h / 60})`;
  }
  protected at(point: Point) {
    return `translate(${point.x} ${-point.y})`;
  }
}

/** The pattern's extent with a margin, in spark units (y up). */
function bounds(pattern: Pattern) {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const p of [...pattern.sparks, ...pattern.empty, ...(pattern.drops ?? [])]) {
    xs.push(p.x);
    ys.push(p.y);
  }
  for (const box of [
    ...pattern.frames,
    ...pattern.groups,
    ...(pattern.cloud ? [pattern.cloud] : []),
  ]) {
    const c = Math.abs(Math.cos(box.angle));
    const s = Math.abs(Math.sin(box.angle));
    const hw = (box.w * c + box.h * s) / 2;
    const hh = (box.w * s + box.h * c) / 2;
    xs.push(box.x - hw, box.x + hw);
    ys.push(box.y - hh, box.y + hh);
  }
  return {
    left: Math.min(...xs) - MARGIN,
    right: Math.max(...xs) + MARGIN,
    bottom: Math.min(...ys) - MARGIN,
    top: Math.max(...ys) + MARGIN,
  };
}
