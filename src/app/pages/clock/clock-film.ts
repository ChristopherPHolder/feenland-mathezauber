import { Component, computed, inject, input } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { CRITTERS, skyAt } from './clock-frame';
import type { ClockItem } from './clock-levels';
import type { ClockMessageKey } from './clock-messages';
import type { Mode } from './clock-stages';
import { at, digital } from './clock-time';
import { FACE_SHOTS, type FaceFilmKind } from './clock-face-film';
import { visitText } from './clock-visits';

/** Which film shows how a turn is played. */
export type ClockFilmKind = 'set' | 'on' | 'ago' | 'length' | 'order' | FaceFilmKind;

export function filmFor(turn: Mode | ClockItem): ClockFilmKind {
  if (turn.task === 'until') return turn.back ? 'ago' : 'on';
  if (turn.task === 'order') return 'order';
  if (turn.lone) return 'lone';
  if (turn.mirror) return 'mirror';
  if (turn.before) return 'before';
  if (turn.off) return 'off';
  const lasts = 'lasts' in turn ? turn.lasts : 'length' in turn && turn.length !== undefined;
  return turn.task === 'length' || lasts ? 'length' : 'set';
}

interface FilmShot {
  readonly caption: ClockMessageKey;
  readonly ms: number;
}

const HOPS: readonly FilmShot[] = [
  { caption: 'demoHopFirst', ms: 1700 },
  { caption: 'demoHopSize', ms: 1700 },
  { caption: 'demoHopNext', ms: 1500 },
  { caption: 'demoHopSize', ms: 1500 },
  { caption: 'demoHopAdd', ms: 2600 },
];

export const FILM_SHOTS: Readonly<Record<Exclude<ClockFilmKind, 'set'>, readonly FilmShot[]>> = {
  on: HOPS,
  ago: [{ caption: 'demoHopBack', ms: 1700 }, ...HOPS.slice(1)],
  length: [
    { caption: 'demoLasts', ms: 1700 },
    { caption: 'demoOnceRound', ms: 2300 },
    { caption: 'demoRest', ms: 2000 },
    { caption: 'demoLength', ms: 2600 },
  ],
  ...FACE_SHOTS,
  order: [
    { caption: 'demoWhoFirst', ms: 1900 },
    { caption: 'demoWhoFirst', ms: 1700 },
    { caption: 'demoCountOn', ms: 2300 },
    { caption: 'demoLastVisit', ms: 2600 },
  ],
};

/** The film's own day: made up, and tapped in this order. */
const VISITS = [
  { friend: 'swim', time: at(15), said: false, tapped: 2 },
  { friend: 'fireworks', time: at(19), said: true, tapped: 3 },
  { friend: 'post', time: at(9, 30), said: false, tapped: 1 },
] as const;

/**
 * One picture of a film (320 by 200) for the turns that are not about setting the hands: hops on
 * the time line, a length wound on the clock, and three visitors put in order.
 */
@Component({
  selector: 'app-clock-film',
  template: `
    <svg viewBox="0 0 320 200" aria-hidden="true">
      <rect class="sky" width="320" height="200" rx="16" [style.fill]="sky()" />
      @switch (kind()) {
        @case ('length') {
          <g class="card" transform="translate(14 22)">
            <rect width="112" height="52" rx="12" />
            <text x="56" y="34">{{ length().minutes }} min</text>
          </g>
          <g class="card" transform="translate(14 118)">
            <rect width="112" height="52" rx="12" />
            <text x="56" y="34">
              {{ step() > 0 ? 1 : '?' }} h {{ step() > 1 ? length().rest : '?' }} min
            </text>
          </g>
          <path class="arrow" d="M70 82v26m-7-8 7 9 7-9" />
          <g transform="translate(224 100)">
            <circle class="rim" r="78" />
            <circle class="face" r="68" />
            <circle class="lap" r="73" pathLength="60" [style.stroke-dashoffset]="lap()" />
            @for (n of numbers; track n) {
              <text class="number" [attr.x]="52 * sin(n * 30)" [attr.y]="-52 * cos(n * 30) + 5">
                {{ n }}
              </text>
            }
            <g class="hand" [style.rotate.deg]="wound() / 2"><path d="M-5 6 0-34 5 6z" /></g>
            <g class="hand" [style.rotate.deg]="wound() * 6"><path d="M-3.5 8 0-56 3.5 8z" /></g>
            <circle class="pin" r="5" />
          </g>
        }
        @case ('order') {
          @for (visit of visits(); track visit.friend; let row = $index) {
            <g
              class="card"
              [class.done]="visit.done"
              [attr.transform]="'translate(14 ' + (10 + row * 62) + ')'"
            >
              <rect width="240" height="54" rx="12" />
              <circle class="critter" cx="28" cy="27" r="15" [style.fill]="visit.body" />
              <circle cx="23" cy="24" r="3" />
              <circle cx="33" cy="24" r="3" />
              <text class="start" x="54" y="35">
                {{ visit.time }}
                <tspan class="part">{{ visit.part }}</tspan>
              </text>
              @if (visit.done) {
                <circle class="badge" cx="216" cy="27" r="14" />
                <text class="badge-text" x="216" y="33">{{ visit.tapped }}</text>
              }
            </g>
          }
        }
        @default {
          <path class="rail" d="M30 130H290" />
          @for (hop of hops(); track hop.n) {
            <path class="hop" [class.waits]="!hop.sized" [attr.d]="hop.path" />
            <path class="tip" [attr.transform]="hop.tip" d="M-13-6 0 0-13 6z" />
            <g
              class="bubble"
              [class.sized]="hop.sized"
              [attr.transform]="'translate(' + hop.mid + ' 62)'"
            >
              <rect x="-22" y="-17" width="44" height="34" rx="17" />
              <text y="7">{{ hop.sized ? hop.size : '?' }}</text>
            </g>
          }
          @for (stop of line().stops; track stop.x) {
            <circle class="stop" [class.far]="stop.far" [attr.cx]="stop.x" cy="130" r="9" />
            <text class="time" [attr.x]="stop.x" y="164">{{ stop.text }}</text>
          }
          @if (step() === 4) {
            <text class="sum" x="160" y="32">{{ line().sum }}</text>
          }
        }
      }
      @if (finger(); as spot) {
        <path
          class="finger"
          [attr.transform]="spot"
          d="M10 18V4a3.5 3.5 0 0 1 7 0v10l7 1.6a4 4 0 0 1 2.8 4.5L25.4 30a7 7 0 0 1-7 5.8H12a7 7 0 0 1-5.6-3L1 26a3 3 0 0 1 4.6-3.9L10 26z"
        />
      }
    </svg>
  `,
  styles: `
    svg {
      display: block;
      width: 100%;
      height: auto;
    }
    .sky {
      transition: fill 0.6s ease;
    }
    .card rect {
      fill: #fffdf5;
      stroke: #c98a3a;
      stroke-width: 3;
    }
    .card.done rect {
      fill: #e2f4e4;
      stroke: #3b8a4c;
    }
    text {
      fill: var(--ink);
      font: 600 19px var(--font-sans);
      text-anchor: middle;
    }
    text.start {
      font-size: 22px;
      text-anchor: start;
    }
    .part {
      font-size: 15px;
    }
    .critter {
      stroke: var(--ink);
      stroke-width: 2;
    }
    .badge {
      fill: #2f7a40;
    }
    text.badge-text {
      fill: #fff;
      font-size: 17px;
    }
    .arrow {
      fill: none;
      stroke: var(--ink);
      stroke-width: 3;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .rim {
      fill: #c98a3a;
    }
    .face {
      fill: #fff8e6;
    }
    .lap {
      fill: none;
      stroke: #ffd84a;
      stroke-width: 9;
      stroke-dasharray: 60;
      rotate: -90deg;
      transition: stroke-dashoffset 1.4s ease-in-out;
    }
    text.number {
      font-size: 13px;
    }
    .hand {
      transition: rotate 1.4s ease-in-out;
    }
    .hand path {
      fill: var(--ink);
    }
    .pin {
      fill: #ffcf33;
    }
    .rail {
      stroke: #7f9ab8;
      stroke-width: 5;
      stroke-linecap: round;
    }
    .hop {
      fill: none;
      stroke: var(--sky-deep);
      stroke-width: 4;
    }
    .hop.waits {
      stroke-dasharray: 8 6;
    }
    .tip {
      fill: var(--sky-deep);
    }
    .bubble rect {
      fill: var(--paper);
      stroke: var(--sky-deep);
      stroke-width: 3;
    }
    .bubble.sized rect {
      fill: var(--sky-deep);
    }
    .bubble.sized text {
      fill: #fff;
    }
    .stop {
      fill: var(--sky-deep);
      stroke: var(--paper);
      stroke-width: 3;
    }
    .stop.far {
      fill: var(--pink);
    }
    text.time {
      font-size: 20px;
    }
    text.sum {
      font-size: 24px;
    }
    .finger {
      fill: #fff;
      stroke: var(--ink);
      stroke-width: 2;
      transition: transform 0.4s ease;
    }
    :host-context(.calm-motion) .hand,
    :host-context(.calm-motion) .lap,
    :host-context(.calm-motion) .finger,
    :host-context(.calm-motion) .sky {
      transition: none;
    }
  `,
})
export class ClockFilm {
  private readonly i = inject(LocaleService);
  readonly kind = input.required<ClockFilmKind>();
  readonly step = input.required<number>();
  /** The turn on screen uses the film's numbers: show other ones. */
  readonly alternate = input(false);
  protected readonly numbers = Array.from({ length: 12 }, (_, index) => index + 1);

  protected readonly length = computed(() =>
    this.alternate() ? { minutes: 75, rest: 15 } : { minutes: 90, rest: 30 },
  );
  /** Minutes wound on the film's clock. */
  protected readonly wound = computed(
    () => [0, 60, this.length().minutes][Math.min(this.step(), 2)],
  );
  /** The gold ring fills with the first round of the long hand. */
  protected readonly lap = computed(() => (this.step() > 0 ? 0 : 60));

  protected readonly visits = computed(() =>
    VISITS.map((visit) => ({
      ...visit,
      ...visitText(this.i.locale(), visit),
      body: CRITTERS[visit.friend].body,
      done: this.step() >= visit.tapped,
    })),
  );

  protected readonly sky = computed(() => {
    if (this.kind() !== 'order') return '#cfe3ff';
    return skyAt([at(6), at(9, 30), at(15), at(19)][this.step()] ?? at(19)).horizon;
  });

  /** The time line of the film: 3:40 to 4:15, or 2:50 to 3:20 when the turn asks just that. */
  protected readonly line = computed(() => {
    const other = this.alternate();
    const back = this.kind() === 'ago';
    const times = other ? [at(2, 50), at(3), at(3, 20)] : [at(3, 40), at(4), at(4, 15)];
    const sizes = other ? [10, 20] : [20, 15];
    const xs = other ? [44, 130, 276] : [44, 180, 276];
    const order = back ? [2, 1, 0] : [0, 1, 2];
    const [first, second] = back ? [sizes[1], sizes[0]] : sizes;
    return {
      stops: times.map((time, n) => ({ x: xs[n], text: digital(time), far: n === order[2] })),
      path: order.map((n) => xs[n]),
      sizes: [first, second],
      sum: `${first} + ${second} = ${first + second}`,
    };
  });
  protected readonly hops = computed(() => {
    const { path, sizes } = this.line();
    const step = this.step();
    return [0, 1]
      .filter((n) => step >= n * 2)
      .map((n) => {
        const [a, b] = [path[n], path[n + 1]];
        const mid = (a + b) / 2;
        const lean = (Math.atan2(68, b - mid) * 180) / Math.PI;
        return {
          n,
          path: `M${a} 124Q${mid} 34 ${b} 124`,
          mid,
          size: sizes[n],
          sized: step > n * 2,
          tip: `translate(${b} 122) rotate(${lean})`,
        };
      });
  });

  protected readonly finger = computed(() => {
    const step = this.step();
    if (this.kind() === 'length')
      // The finger leads the tip of the long hand, then rests by the answer.
      return ['translate(214 26)', 'translate(214 26)', 'translate(214 150)', 'translate(92 150)'][
        step
      ];
    if (this.kind() === 'order')
      return ['translate(244 160)', 'translate(244 160)', 'translate(244 36)', 'translate(244 98)'][
        step
      ];
    if (step === 4) return null;
    const { path } = this.line();
    return `translate(${path[step < 2 ? 1 : 2] - 13} 128)`;
  });

  protected sin(degrees: number) {
    return Math.sin((degrees * Math.PI) / 180);
  }
  protected cos(degrees: number) {
    return Math.cos((degrees * Math.PI) / 180);
  }
}
