import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { MotionPreference } from '../../core/motion';
import {
  SHEET_COLUMNS,
  SHEET_ROWS,
  SHEET_URL,
  sheetPlace,
  type ToyId,
} from '../../shared/toys/toy-list';
import { XrayBody } from './xray-body';
import { XrayDoctor } from './xray-doctor';
import { type Light, lightWhen, type XrayFrame } from './xray-frame';
import type { XrayLayout } from './xray-layout';
import { CASTS, FILM, ROOM } from './xray-looks';
import { doctorSpot } from './xray-sleepy';

const cropOf = (id: ToyId): string => `${sheetPlace(id).join(' ')} 1 1`;
let clips = 0;
/** How fast the light follows (per second): nearly at once, but never with a jump. */
const FOLLOWS = 16;
/** Opening for the whole photo is slower, so that it can be seen. */
const OPENS = 5;
/** From a cool to a hot edge. */
const warmColour = (warm: number): string => `hsl(${Math.round(215 - 215 * warm)} 90% ${60 - 6 * warm}%)`; // prettier-ignore

/**
 * The patient and the light over it. It lies over the clinic, in 3D or flat, and is drawn the same
 * over both, because a light has to be sharp to the pixel.
 */
@Component({
  selector: 'app-xray-patient',
  imports: [XrayBody, XrayDoctor],
  template: `
    @let one = frame();
    @let at = layout();
    <svg [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height" aria-hidden="true">
      <defs>
        <clipPath [attr.id]="clip">
          <circle [attr.cx]="light().at[0]" [attr.cy]="light().at[1]" [attr.r]="light().r" />
        </clipPath>
        <clipPath [attr.id]="clip + '-frame'">
          <rect
            [attr.x]="edge().x"
            [attr.y]="edge().y"
            [attr.width]="edge().width"
            [attr.height]="edge().height"
            rx="6"
          />
        </clipPath>
        <!-- Everything that is there in one colour: a shadow on the photo. -->
        <filter [attr.id]="clip + '-shadow'" color-interpolation-filters="sRGB">
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 0.85  0 0 0 0 0.54  0 0 0 1 0" />
        </filter>
        <radialGradient [attr.id]="clip + '-dark'">
          <stop offset="0" [attr.stop-color]="film.deep" />
          <stop offset="1" [attr.stop-color]="film.dark" />
        </radialGradient>
      </defs>
      <g [attr.transform]="'translate(' + at.left + ' ' + at.top + ') scale(' + at.scale + ')'">
        @for (guest of guests(); track guest.id) {
          <g [attr.transform]="guest.at">
            <g class="patient" data-mood="party" [style.--n]="$index">
              <g appXrayBody [patient]="guest.id" />
            </g>
          </g>
        }
        @for (key of [one.number]; track key) {
          <g class="patient" [attr.data-mood]="one.mood">
            @if (one.screen !== 'shut' && !guests().length) {
              <g appXrayBody [patient]="one.patient" [behind]="one.behind" />
            }
            @if (!guests().length) {
              @for (cast of one.casts; track cast.n) {
                <g
                  class="cast"
                  [class.off]="cast.off"
                  [attr.transform]="'translate(' + cast.at + ') rotate(' + cast.turn + ')'"
                >
                  <g class="shell" [attr.fill]="castColours[$index % 4]">
                    <rect
                      x="-6"
                      [attr.y]="-castHigh(cast)"
                      width="12"
                      [attr.height]="castHigh(cast) * 2"
                      rx="2.4"
                    />
                    <path
                      [attr.d]="
                        'M-3 ' +
                        -castHigh(cast) +
                        'v' +
                        castHigh(cast) * 2 +
                        'M1.500 ' +
                        -castHigh(cast) +
                        'v' +
                        castHigh(cast) * 2
                      "
                    />
                  </g>
                </g>
              }
            }
            @if (!guests().length && one.crack?.mended && one.crack; as crack) {
              <g
                class="plaster"
                [attr.transform]="'translate(' + crack.at + ') rotate(' + crack.turn + ')'"
              >
                <rect
                  x="-6"
                  [attr.y]="-crack.wide * 1.35"
                  width="12"
                  [attr.height]="crack.wide * 2.7"
                  rx="2.4"
                />
                <path
                  [attr.d]="
                    'M-4 ' +
                    -crack.wide * 1.3 +
                    'l2.400 ' +
                    crack.wide * 2.6 +
                    'M0 ' +
                    -crack.wide * 1.3 +
                    'l2.400 ' +
                    crack.wide * 2.6
                  "
                />
              </g>
            }
          </g>
          @if (one.screen !== 'none' && one.mood !== 'party') {
            <g
              class="screen"
              [class.opens]="one.screen === 'open'"
              [class.leaves]="one.mood === 'leaves'"
            >
              @for (x of [2, 41, 80]; track x) {
                <rect class="wood" [attr.x]="x" y="4" width="38" height="108" rx="2" />
                <rect class="paper" [attr.x]="x + 3" y="7" width="32" height="98" rx="1.5" />
                <path
                  class="leaf"
                  [attr.d]="'M' + (x + 19) + ' 88q-9-13 0-26q9 13 0 26M' + (x + 19) + ' 96V70'"
                />
              }
            </g>
          }
        }
        <g [attr.clip-path]="'url(#' + clip + '-frame)'">
          <circle
            class="ground"
            [attr.cx]="light().at[0]"
            [attr.cy]="light().at[1]"
            [attr.r]="light().r"
            [attr.fill]="'url(#' + clip + '-dark)'"
          />
          <g [attr.clip-path]="'url(#' + clip + ')'">
            @for (key of [one.number]; track key) {
              <g class="patient" [attr.data-mood]="one.mood === 'glad' ? 'play' : one.mood">
                @if (one.shape) {
                  <g appXrayBody class="shadow" look="shape" [patient]="one.patient" />
                }
                <g
                  appXrayBody
                  [look]="one.organs ? 'organs' : 'bones'"
                  [patient]="one.patient"
                  [lit]="one.lit"
                  [wrong]="one.wrong"
                  [face]="!!one.traveller"
                  [gap]="one.gap"
                  [half]="one.half"
                  [behind]="one.behind"
                />
                @for (cast of one.casts; track cast.n) {
                  <g [attr.transform]="'translate(' + cast.at + ') rotate(' + cast.turn + ')'">
                    @if (!cast.off) {
                      <rect
                        class="veil"
                        x="-6"
                        [attr.y]="-castHigh(cast)"
                        width="12"
                        [attr.height]="castHigh(cast) * 2"
                        rx="2.4"
                      />
                    }
                    @if (cast.cracked) {
                      <path class="crack" [attr.d]="crackLine(cast.wide)" />
                    }
                  </g>
                }
                @if (one.crack && !one.crack.mended) {
                  <g
                    [attr.transform]="
                      'translate(' + one.crack.at + ') rotate(' + one.crack.turn + ')'
                    "
                  >
                    <path class="crack" [attr.d]="crackLine(one.crack.wide)" />
                  </g>
                }
                @for (thing of things(); track thing.toy) {
                  @if (!thing.out) {
                    <g [attr.transform]="'translate(' + thing.at + ')'">
                      @if (one.dark) {
                        <circle class="hollow" r="9.8" />
                        <g [attr.filter]="'url(#' + clip + '-shadow)'">
                          <svg x="-8" y="-8" width="16" height="16" [attr.viewBox]="thing.crop">
                            <image
                              [attr.href]="sheet"
                              [attr.width]="columns"
                              [attr.height]="rows"
                            />
                          </svg>
                        </g>
                      } @else {
                        <circle class="halo" r="6.4" />
                        <svg
                          x="-5.500"
                          y="-5.500"
                          width="11"
                          height="11"
                          [attr.viewBox]="thing.crop"
                        >
                          <image [attr.href]="sheet" [attr.width]="columns" [attr.height]="rows" />
                        </svg>
                      }
                    </g>
                  }
                }
              </g>
            }
          </g>
        </g>
        @if (light().r > 80) {
          <rect
            class="plate"
            [attr.x]="edge().x"
            [attr.y]="edge().y"
            [attr.width]="edge().width"
            [attr.height]="edge().height"
            rx="6"
          />
        }
        @if (rim() > 1.5) {
          <circle
            class="rim"
            [attr.cx]="light().at[0]"
            [attr.cy]="light().at[1]"
            [attr.r]="light().r + 0.6"
            [attr.stroke]="warm()"
          />
          <g [attr.transform]="doctorAt()">
            <g appXrayDoctor [tired]="one.tired" [sleepy]="sleepy()" [mirrored]="side() < 0" />
          </g>
        }
        @for (thing of things(); track thing.toy) {
          @if (thing.out) {
            <g [attr.transform]="'translate(' + thing.at + ')'">
              <g class="pops">
                <svg x="-8" y="-8" width="16" height="16" [attr.viewBox]="thing.crop">
                  <image [attr.href]="sheet" [attr.width]="columns" [attr.height]="rows" />
                </svg>
              </g>
            </g>
          }
        }
        @if (one.traveller && one.mood !== 'leaves' && one.mood !== 'party'; as travels) {
          <g
            class="travels"
            [style.transform]="
              'translate(' + one.traveller!.at[0] + 'px,' + one.traveller!.at[1] + 'px)'
            "
          >
            <circle class="bite" r="4.6" />
            @if (one.traveller!.toy; as toy) {
              <svg x="-4" y="-4" width="8" height="8" [attr.viewBox]="cropOf(toy)">
                <image [attr.href]="sheet" [attr.width]="columns" [attr.height]="rows" />
              </svg>
            } @else {
              <path
                class="puff"
                d="M-3 1.400q-1.200-2.400 1-2.900q.8-2 2.700-1.100q2.200-.6 2.200 1.500q1.500 1.500-.5 2.600z"
              />
            }
          </g>
        }
      </g>
    </svg>
  `,
  styleUrl: './xray-patient.css',
})
export class XrayPatient {
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly frame = input.required<XrayFrame>();
  readonly layout = input.required<XrayLayout>();

  protected readonly clip = `xray-light-${++clips}`;
  protected readonly film = FILM;
  protected readonly room = ROOM;
  protected readonly sheet = SHEET_URL;
  protected readonly columns = SHEET_COLUMNS;
  protected readonly rows = SHEET_ROWS;
  protected readonly cropOf = cropOf;

  /** The light as it is drawn: it glides to where the frame wants it. */
  protected readonly light = signal<Light>({ at: [24, 24], r: 18 });
  /** How tired the doctor looks: it gets tired slowly and is awake again at once. */
  protected readonly sleepy = signal(0);
  protected readonly rim = computed(() => {
    const { r } = this.light();
    return r > 30 ? 0 : r;
  });
  /** The photo ends where the picture ends, however far the light opens. */
  protected readonly edge = computed(() => {
    const { left, top, scale, width, height } = this.layout();
    return {
      x: -left / scale,
      y: -top / scale,
      width: width / scale,
      height: height / scale,
    };
  });
  protected readonly warm = computed(() => {
    const { warm } = this.frame();
    return warm === null ? '#ffe9a0' : warmColour(warm);
  });
  protected readonly things = computed(() =>
    this.frame().things.map((thing) => ({ ...thing, crop: cropOf(thing.toy) })),
  );
  /** At the party they stand side by side, the first ones a little behind the others. */
  protected readonly guests = computed(() => {
    const { guests, mood } = this.frame();
    if (mood !== 'party') return [];
    const size = guests.length > 2 ? 0.52 : guests.length > 1 ? 0.62 : 0.9;
    return guests.map((id, n) => {
      const behind = guests.length > 2 && n < 2;
      const row = guests.length > 2 ? 2 : guests.length;
      const x = 60 + ((n % 2) - (row - 1) / 2) * 60 - 60 * size;
      const y = 111 - 111 * size - (behind ? 44 : 0);
      return { id, at: `translate(${x} ${y}) scale(${size})` };
    });
  });
  protected crackLine(wide: number) {
    return `M-0.6 ${-wide * 0.62}L1 ${-wide * 0.25}L-1.1 ${wide * 0.1}L0.700 ${wide * 0.62}`;
  }
  protected readonly castColours = CASTS;
  protected castHigh({ wide }: { readonly wide: number }) {
    return Math.max(4.2, wide * 1.35);
  }
  /** Beside the light, on the side where there is room. */
  protected readonly side = computed((): 1 | -1 => {
    const { at, r } = this.light();
    const { left, scale, width } = this.layout();
    return left + (at[0] + r + 24) * scale > width ? -1 : 1;
  });
  protected readonly doctorAt = computed(() => {
    const {
      at: [x, y],
      r,
    } = this.light();
    const { top, scale } = this.layout();
    const py = top + y * scale;
    const side = this.side();
    const sleepy = this.sleepy();
    const [dx, dy] = doctorSpot(r, sleepy, side, py - (r + 14) * scale < 0);
    // The head gets heavy, and in the end it sits upright on its cushion.
    const nods = this.frame().tired ? 0 : -sleepy * 16;
    return `translate(${(x + dx).toFixed(2)} ${(y + dy).toFixed(2)}) scale(${side * 0.92} 0.92) rotate(${nods.toFixed(1)})`;
  });

  constructor() {
    let raf = 0;
    let before = 0;
    let number: number | null = null;
    const view = this.host.nativeElement.ownerDocument.defaultView;
    const calm = () =>
      this.motion.calm() || !!view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const step = (now: number) => {
      raf = 0;
      const goal = untracked(() => lightWhen(this.frame()));
      const { at, r } = untracked(this.light);
      const dt = Math.min(0.05, (now - before) / 1000 || 0.016);
      before = now;
      const opening = goal.r > 40 || r > 40 || goal.r === 0;
      const share = 1 - Math.exp(-(opening ? OPENS : FOLLOWS) * dt);
      const next: Light = {
        at: [at[0] + (goal.at[0] - at[0]) * share, at[1] + (goal.at[1] - at[1]) * share],
        r: r + (goal.r - r) * share,
      };
      const far = Math.abs(next.at[0] - goal.at[0]) + Math.abs(next.at[1] - goal.at[1]) + Math.abs(next.r - goal.r); // prettier-ignore
      this.light.set(far < 0.05 ? goal : next);
      const wants = untracked(this.frame).sleepy;
      const was = untracked(this.sleepy);
      const tires = was + (wants - was) * (1 - Math.exp(-5 * dt));
      const drowsy = Math.abs(tires - wants) > 0.002;
      this.sleepy.set(drowsy ? tires : wants);
      if (far >= 0.05 || drowsy) raf = requestAnimationFrame(step);
    };
    effect(() => {
      const goal = lightWhen(this.frame());
      const fresh = number !== this.frame().number;
      number = this.frame().number;
      untracked(() => {
        // A new patient has its own beginning; under calm motion nothing glides.
        if (fresh || calm()) {
          this.sleepy.set(this.frame().sleepy);
          return this.light.set(goal);
        }
        if (raf) return;
        before = performance.now();
        raf = requestAnimationFrame(step);
      });
    });
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(raf));
  }
}
