import { Component, computed, input } from '@angular/core';
import { Bits } from '../../shared/bits/bits-art';
import type { VoltFrame } from './volt-frame';
import { EYES } from './volt-house';
import { behind, RESIDENT_Z, UNIT, type VoltLayout } from './volt-layout';
import { batteryAt, type Dot, footAt, gapAt, houseOf, lampAt, roomBox, switchAt, WAY_APART, wayOut } from './volt-plans'; // prettier-ignore
import { THING_BITS } from './volt-things';

let drawings = 0;
/** An arrow that goes round, with the clock. */
const ROUND = 'M-3 1.7A3.450 3.450 0 1 1 1.700 3';
const TIP = 'M.2 3.900l2.300.4-1.300-2.900z';
const RAYS = Array.from({ length: 8 }, (_, n) => (n - 0.5) * 36 - 36);

/**
 * Battery, cables, switches, lamps, and the eyes in the dark: everything that has to be sharp to the
 * pixel lies over the house, whether that is the 3D one, the flat one or the one in the film.
 */
@Component({
  selector: 'app-volt-wiring',
  imports: [Bits],
  template: `
    @let f = frame();
    <svg
      [attr.viewBox]="'0 0 ' + layout().width + ' ' + layout().height"
      aria-hidden="true"
      [class.leaves]="f.mood === 'leaves'"
    >
      <defs>
        <radialGradient [attr.id]="glowId">
          <stop offset="0" stop-color="#fff3b8" stop-opacity=".95" />
          <stop offset=".35" stop-color="#ffdf87" stop-opacity=".5" />
          <stop offset="1" stop-color="#ffdf87" stop-opacity="0" />
        </radialGradient>
      </defs>
      <g [attr.transform]="place()">
        @for (one of eyes(); track one.n) {
          @if (one.mood === 'waits') {
            <g class="eyes" [style.animation-delay.s]="-one.n * 1.3">
              @for (x of one.xs; track x) {
                <ellipse class="eye" [attr.cx]="x" [attr.cy]="one.y" rx="1.25" ry="1.5" />
                <circle [attr.cx]="x" [attr.cy]="one.y + 0.1" r=".7" fill="#2a2147" />
              }
            </g>
          } @else if (one.mood === 'sleeps') {
            @for (x of one.xs; track x) {
              <path class="lid" [attr.d]="'M' + (x - 1.1) + ' ' + one.y + 'q1.1 1.3 2.200 0'" />
            }
          }
          @if (one.mood === 'grumpy') {
            <path
              class="cross"
              [attr.transform]="'translate(' + (one.xs[1]! + 4.5) + ' ' + (one.y - 5) + ')'"
              d="M-1.800-.6q1.200 0 1.200-1.200M1.800-.6q-1.200 0-1.200-1.200M-1.800 .6q1.200 0 1.200 1.200M1.800 .6q-1.200 0-1.200 1.200"
            />
          }
        }
        @for (lamp of lamps(); track lamp.n) {
          @if (lamp.glow) {
            <circle
              [attr.cx]="lamp.at[0]"
              [attr.cy]="lamp.at[1] + 7"
              [attr.r]="lamp.glow > 0.8 ? 19 : 12"
              [attr.fill]="'url(#' + glowId + ')'"
              [attr.opacity]="lamp.glow > 0.8 ? 0.9 : 0.6"
            />
          }
          @if (lamp.marked) {
            <rect
              class="room"
              [class.wrong]="lamp.shown && lamp.wrong"
              [attr.x]="lamp.box.x + 2.2"
              [attr.y]="lamp.box.y + 1.6"
              [attr.width]="lamp.box.w - 4.4"
              [attr.height]="lamp.box.h - 3.2"
              rx="2.500"
            />
          }
        }

        <!-- The switches' boards lie under the cables, and the levers over them. -->
        @for (wire of f.wires; track wire.key) {
          @for (piece of wire.pieces; track $index) {
            <path class="edge" [attr.d]="piece" />
            <path class="wire" [attr.d]="piece" [attr.stroke]="wire.color" />
            @if (wire.runs) {
              <path class="current" [class.back]="wire.runs < 0" [attr.d]="piece" />
            }
          }
          @for (end of wire.ends; track $index) {
            <circle class="bare" [attr.cx]="end[0]" [attr.cy]="end[1]" r="1.500" />
          }
        }
        @if (pull(); as pull) {
          <path class="edge" [attr.d]="pull" />
          <path class="wire pulls" [attr.d]="pull" />
        }

        <g [attr.transform]="'translate(' + battery() + ')'" class="battery" [class.hot]="f.hot">
          <rect class="nub" x="-2.200" y="-10.900" width="4.400" height="3" rx="1" />
          <rect class="nub" x="-2.200" y="7.900" width="4.400" height="3" rx="1" />
          <rect class="case" x="-7.500" y="-8.500" width="15" height="17" rx="2.600" />
          <path
            class="plus"
            d="M-7.500 0v-5.900a2.600 2.600 0 0 1 2.600-2.600h9.800a2.600 2.600 0 0 1 2.600 2.600V0z"
          />
          <path class="sign" d="M-2.300-4.300h4.600M0-6.600v4.600M-2.300 4.300h4.600" />
          @if (f.hot) {
            <path class="steam" d="M-5-12q-2-2 0-4t0-4M0-13q-2-2 0-4t0-4M5-12q-2-2 0-4t0-4" />
          }
        </g>

        @for (one of switches(); track one.n) {
          <g [attr.transform]="one.place">
            @if (one.ways) {
              <rect class="board" x="-11" y="-9" width="22" height="18" rx="2.400" />
              <path class="track" [attr.d]="'M8-' + apart + 'h-3M8 ' + apart + 'h-3'" />
              <circle class="post" cx="-8" r="2.100" />
              <circle class="post" cx="8" [attr.cy]="-apart" r="2.100" />
              <circle class="post" cx="8" [attr.cy]="apart" r="2.100" />
              <g class="lever" [class.up]="!one.closed" [class.down]="one.closed">
                <line x1="-8" x2="8" y1="0" y2="0" />
                <circle cx="3" r="2.400" />
              </g>
            } @else {
              <rect class="board" x="-11" y="-4.200" width="22" height="8.400" rx="2" />
              <circle class="post" cx="-8" r="2.100" />
              <circle class="post" cx="8" r="2.100" />
              <g class="lever" [class.open]="!one.closed">
                <line x1="-8" x2="7.500" y1="0" y2="0" />
                <circle cx="3.500" r="2.400" />
              </g>
            }
          </g>
        }
        @if (f.gap; as gap) {
          <g [attr.transform]="'translate(' + gapPlace() + ')'">
            <rect class="board" x="-11" y="-6.200" width="22" height="12.400" rx="2.400" />
            @if (gap.thing; as thing) {
              <g class="laid" [appBits]="bits[thing]"></g>
            } @else {
              <rect class="hole" x="-5" y="-4" width="10" height="8" rx="2" />
              <text class="ask" y="2.300">?</text>
            }
            <path class="clip" d="M-10.500 0h4M10.500 0h-4" />
            <circle class="post" cx="-8" r="1.700" />
            <circle class="post" cx="8" r="1.700" />
          </g>
        }

        @for (lamp of lamps(); track lamp.n) {
          <g [attr.transform]="'translate(' + lamp.at + ')'">
            <path class="arm" d="M-9 0h18" />
            <circle class="post" cx="-9" r="1.700" />
            <circle class="post" cx="9" r="1.700" />
            @if (lamp.fan) {
              <g transform="translate(0 8.600)">
                <circle class="cage" [class.shines]="lamp.glow > 0" r="6.900" />
                <g class="blades" [class.spins]="lamp.turns" [class.back]="lamp.turns < 0">
                  @for (turn of blades; track turn) {
                    <path
                      class="blade"
                      [class.first]="!turn"
                      [attr.transform]="'rotate(' + turn + ')'"
                      d="M-.8-1C-3-3-2.600-6 0-6.200 1.800-6 1.900-3.400 .8-1z"
                    />
                  }
                </g>
                <circle class="hub" r="1.700" />
                @if (lamp.turns) {
                  <g [attr.transform]="'scale(' + lamp.turns + ' 1)'">
                    @for (turn of [0, 180]; track turn) {
                      <g [attr.transform]="'rotate(' + turn + ')'">
                        <path class="sweep" d="M7.500-4.700A8.850 8.850 0 0 1 7.500 4.700" />
                        <path class="sweep-tip" d="M5.900 7.200l3.200-1.400-2.900-2z" />
                      </g>
                    }
                  </g>
                }
              </g>
            } @else if (lamp.state !== 'gone') {
              <circle
                class="bulb"
                [class.shines]="lamp.glow > 0"
                [class.weak]="lamp.glow > 0 && lamp.glow < 0.8"
                [class.dead]="lamp.state === 'broken'"
                cy="7.400"
                r="5"
              />
              @if (lamp.state === 'broken') {
                <path
                  class="crack"
                  d="M-3 4.200l2 2.200-1.600 1.800 2.200 2.200M2.200 5l-1.200 2 1.800 1.400"
                />
              } @else {
                <path
                  class="thread"
                  [class.shines]="lamp.glow > 0"
                  d="M-1.800 3v3.200l1 1.600.8-1.600.8 1.600 1-1.600V3"
                />
              }
            }
            <rect class="socket" x="-2.900" y="-1.700" width="5.800" height="4.900" rx="1.100" />
            @if (lamp.marked) {
              @for (turn of rays; track turn) {
                <path
                  class="ray"
                  [attr.transform]="'translate(0 7.4) rotate(' + turn + ')'"
                  d="M6.800 0h2.600"
                />
              }
            }
          </g>
        }

        @for (one of eyes(); track one.n) {
          @if (one.wish) {
            <g [attr.transform]="'translate(' + one.bubble + ')'">
              <path
                class="bubble"
                d="M6 4.500l3.600 3-5-.6z"
                [attr.transform]="'scale(' + one.side + ' 1)'"
              />
              <circle class="bubble" r="6.200" />
              @if (one.wish === 'with' || one.wish === 'against') {
                <g [attr.transform]="'scale(' + (one.wish === 'with' ? 1.15 : -1.15) + ' 1.15)'">
                  <path class="round" [attr.d]="round" />
                  <path class="round-tip" [attr.d]="tip" />
                </g>
              } @else if (one.wish === 'light') {
                <circle cy="-1" r="2.700" fill="#ffd23e" />
                <path class="screw" d="M-1.100 2.400h2.200M-.8 3.500h1.600" />
              } @else {
                <path
                  class="zz"
                  d="M-3.600 .2h3.200l-3.200 3.600h3.200M.4-3.600h2.600l-2.600 3h2.600"
                />
              }
            </g>
          }
        }
        @for (foot of feet(); track foot.key) {
          <g [attr.transform]="'translate(' + foot.at + ')'">
            @if (foot.ring) {
              <circle class="ring" r="4.600" />
            }
            <circle class="foot" [class.on]="foot.on" [class.free]="foot.free" r="2.700" />
          </g>
        }
        @if (f.covered; as at) {
          <g [attr.transform]="'translate(' + at + ')'" class="mark">
            <circle r="5.600" />
            <text y="2.400">?</text>
          </g>
        }
        @for (mark of f.marks; track mark.n) {
          <g
            [attr.transform]="'translate(' + mark.at + ')'"
            class="mark"
            [class.struck]="mark.struck"
            [class.right]="mark.right"
          >
            <circle r="4.900" />
            <text y="2.400">{{ mark.letter }}</text>
            @if (mark.struck) {
              <path d="M-3.600-3.600l7.200 7.200" />
            }
          </g>
        }
      </g>
    </svg>
  `,
  styleUrl: './volt-wiring.css',
})
export class VoltWiring {
  readonly frame = input.required<VoltFrame>();
  readonly layout = input.required<VoltLayout>();
  /** A cable on its way from a foot to the finger. */
  readonly pull = input<string | null>(null);

  protected readonly glowId = `volt-glow-${++drawings}`;
  protected readonly bits = THING_BITS;
  protected readonly rays = RAYS;
  protected readonly round = ROUND;
  protected readonly tip = TIP;
  protected readonly blades = [0, 90, 180, 270];
  protected readonly apart = WAY_APART;
  protected readonly house = computed(() => houseOf(this.frame().rooms));
  protected readonly place = computed(() => {
    const { left, top, scale } = this.layout();
    return `translate(${left} ${top}) scale(${scale})`;
  });
  protected readonly battery = computed(() => batteryAt(this.house()));
  protected readonly gapPlace = computed(() => gapAt(this.house()));
  protected readonly lamps = computed(() => {
    const { lamps, on, mood } = this.frame();
    return lamps.map((lamp) => ({
      ...lamp,
      at: lampAt(this.house(), lamp.n),
      box: roomBox(this.house(), lamp.n),
      shown: on && mood !== 'play',
    }));
  });
  protected readonly switches = computed(() => {
    const { switches, spots } = this.frame();
    return switches.map((one) => {
      const { at, upright } = switchAt(this.house(), spots[one.n - 1]!);
      const turn = one.ways
        ? upright
          ? 'rotate(90)'
          : `scale(${wayOut(spots[one.n - 1]!)} 1)`
        : `rotate(${upright ? -90 : 0})`;
      return { ...one, place: `translate(${at.join(' ')}) ${turn}` };
    });
  });
  protected readonly eyes = computed(() => {
    const { residents, rooms } = this.frame();
    return residents.map((one) => {
      const { x, y, w, h } = roomBox(this.house(), one.n);
      const eye = (by: number): Dot =>
        behind(rooms, [x + w / 2 + by * EYES.x * UNIT, y + h + EYES.y * UNIT], RESIDENT_Z);
      const [left, right] = [eye(-1), eye(1)];
      // Whoever lives on the left thinks towards the middle of the house: there no cable runs.
      const side = x ? 1 : -1;
      const bubble = [(side > 0 ? left : right)[0] - side * 11, left[1] - 3.5];
      return { ...one, xs: [left[0], right[0]], y: left[1], side, bubble };
    });
  });
  protected readonly feet = computed(() => {
    const { feet, picked, rings, wires, spots, rooms, switches } = this.frame();
    if (!feet) return [];
    const used = new Set(wires.flatMap(({ key }) => key.split(' ').slice(1)));
    const all = ['b+', 'b-', ...this.frame().lamps.flatMap(({ n }) => [`l${n}a`, `l${n}b`]), ...switches.flatMap(({ n, ways }) => ['a', 'b', ...(ways ? ['c'] : [])].map((side) => `s${n}${side}`))]; // prettier-ignore
    const ways = switches.flatMap((one) => (one.ways ? [one.n] : []));
    return all.map((key) => ({
      key,
      at: footAt(houseOf(rooms), spots, key, ways),
      on: picked === key,
      ring: rings.includes(key),
      free: !used.has(key),
    }));
  });
}
