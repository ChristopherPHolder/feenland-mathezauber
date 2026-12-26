import { Component, computed, inject, input } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { clockText, type ClockMessageKey } from './clock-messages';
import { at, digital, handAngles } from './clock-time';

/** The films of one clock face: no long hand, a mirror, winding back, and a clock that is slow. */
export type FaceFilmKind = 'lone' | 'mirror' | 'before' | 'off';

interface FaceShot {
  readonly caption: ClockMessageKey;
  readonly ms: number;
}

export const FACE_SHOTS: Readonly<Record<FaceFilmKind, readonly FaceShot[]>> = {
  lone: [
    { caption: 'demoLone1', ms: 1700 },
    { caption: 'demoLone2', ms: 1900 },
    { caption: 'demoLone3', ms: 2100 },
    { caption: 'demoLone4', ms: 2600 },
  ],
  mirror: [
    { caption: 'demoMirror1', ms: 1700 },
    { caption: 'demoMirror2', ms: 2600 },
    { caption: 'demoMirror3', ms: 2800 },
  ],
  before: [
    { caption: 'demoBefore1', ms: 1700 },
    { caption: 'demoBefore2', ms: 1900 },
    { caption: 'demoBefore3', ms: 1900 },
    { caption: 'demoBefore4', ms: 2600 },
  ],
  off: [
    { caption: 'demoOff1', ms: 2100 },
    { caption: 'demoOff2', ms: 2100 },
    { caption: 'demoOff3', ms: 2600 },
  ],
};

export function faceFilmKind(kind: string): FaceFilmKind | null {
  return kind in FACE_SHOTS ? (kind as FaceFilmKind) : null;
}

/** Where the hands stand at each step of a film, and the times of a second set. */
const DIALS: Readonly<Record<FaceFilmKind, readonly (readonly number[])[]>> = {
  lone: [
    [at(3), at(3), at(3, 30), at(3, 30)],
    [at(8), at(8), at(8, 30), at(8, 30)],
  ],
  mirror: [
    [at(4, 10), at(4, 10), at(4, 10)],
    [at(1, 20), at(1, 20), at(1, 20)],
  ],
  before: [
    [at(4, 15), at(4), at(3, 35), at(3, 35)],
    [at(7, 15), at(7), at(6, 50), at(6, 50)],
  ],
  off: [
    [at(2, 55), at(3, 5), at(3, 5)],
    [at(9, 50), at(10), at(10)],
  ],
};

/** One picture (320 by 200) of a film about the face itself; the numbers are made up. */
@Component({
  selector: 'app-clock-face-film',
  template: `
    <svg viewBox="0 0 320 200" aria-hidden="true">
      <rect class="sky" width="320" height="200" rx="16" />
      @if (ask(); as ask) {
        <g class="card" transform="translate(14 26)">
          <rect width="118" height="62" rx="12" />
          @for (line of ask; track line; let row = $index) {
            <text x="59" [attr.y]="(ask.length > 1 ? 26 : 39) + row * 24" [class.small]="row">
              {{ line }}
            </text>
          }
        </g>
      }
      <g class="card answer" [class.shown]="answer()" transform="translate(14 112)">
        <rect width="118" height="62" rx="12" />
        <text x="59" y="40">{{ answer() || '?' }}</text>
      </g>
      <g transform="translate(224 100)">
        <g class="turn" [class.mirrored]="mirrored()">
          @if (kind() === 'mirror') {
            <circle class="glass" [class.away]="!mirrored()" r="86" />
          }
          <circle class="rim" r="78" />
          <circle class="face" r="70" />
          @for (n of numbers; track n) {
            <text
              class="number"
              [class.lit]="lit() === n"
              [attr.x]="54 * sin(n * 30)"
              [attr.y]="-54 * cos(n * 30) + 5"
            >
              {{ n }}
            </text>
          }
          <g class="hand" [style.rotate.deg]="angles().hour"><path d="M-5.5 7 0-36 5.5 7z" /></g>
          <g class="hand long" [class.away]="alone()" [style.rotate.deg]="angles().minute">
            <path d="M-3.5 8 0-58 3.5 8z" />
          </g>
          <circle class="pin" r="5" />
        </g>
      </g>
    </svg>
  `,
  styles: `
    svg {
      display: block;
      width: 100%;
      height: auto;
    }
    .sky {
      fill: #cfe3ff;
    }
    .card rect {
      fill: #fffdf5;
      stroke: #c98a3a;
      stroke-width: 3;
    }
    .card.shown rect {
      fill: #e2f4e4;
      stroke: #3b8a4c;
    }
    text {
      fill: var(--ink);
      font: 600 24px var(--font-sans);
      text-anchor: middle;
    }
    text.small {
      font-size: 17px;
    }
    .rim {
      fill: #c98a3a;
    }
    .glass {
      fill: #dfe9f5;
      stroke: #8fa6c4;
      stroke-width: 3;
      transition: opacity 0.4s ease;
    }
    .face {
      fill: #fff8e6;
    }
    text.number {
      font-size: 14px;
    }
    text.number.lit {
      fill: var(--pink);
      font-size: 19px;
    }
    .turn {
      transition: scale 0.7s ease-in-out;
    }
    .turn.mirrored {
      scale: -1 1;
    }
    .hand {
      transition:
        rotate 1.2s ease-in-out,
        opacity 0.5s ease;
    }
    .hand path {
      fill: var(--ink);
    }
    .hand.long path {
      fill: #3d3470;
    }
    .away {
      opacity: 0;
    }
    .pin {
      fill: #ffcf33;
    }
    :host-context(.calm-motion) .hand,
    :host-context(.calm-motion) .turn,
    :host-context(.calm-motion) .glass {
      transition: none;
    }
  `,
})
export class ClockFaceFilm {
  private readonly i = inject(LocaleService);
  readonly kind = input.required<FaceFilmKind>();
  readonly step = input.required<number>();
  /** The turn on screen uses the film's numbers: show other ones. */
  readonly alternate = input(false);
  protected readonly numbers = Array.from({ length: 12 }, (_, index) => index + 1);

  private readonly dials = computed(() => DIALS[this.kind()][this.alternate() ? 1 : 0]);
  private readonly dial = computed(
    () => this.dials()[Math.min(this.step(), this.dials().length - 1)],
  );
  protected readonly angles = computed(() => handAngles(this.dial()));
  protected readonly mirrored = computed(() => this.kind() === 'mirror' && this.step() < 2);
  protected readonly alone = computed(() => this.kind() === 'lone' && this.step() < 3);
  /** The number a child follows round the mirror. */
  protected readonly lit = computed(() =>
    this.kind() === 'mirror' && this.step() === 1 ? 1 : null,
  );
  /** What the card asks: a time and minutes to wind, or how slow the clock is. */
  protected readonly ask = computed<readonly string[] | null>(() => {
    const [from, , to] = this.dials();
    if (this.kind() === 'before') return [digital(from), `− ${from - to} min`];
    if (this.kind() === 'off')
      return [clockText(this.i.locale(), 'slowShort', { n: to - from }), digital(from)];
    return null;
  });
  protected readonly answer = computed(() => {
    const last = this.dials().length - 1;
    const step = this.step();
    if (this.kind() === 'lone') return step ? digital(this.dial()) : '';
    return step >= last ? digital(this.dial()) : '';
  });

  protected sin(degrees: number) {
    return Math.sin((degrees * Math.PI) / 180);
  }
  protected cos(degrees: number) {
    return Math.cos((degrees * Math.PI) / 180);
  }
}
