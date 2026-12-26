import { Component, computed, input, linkedSignal } from '@angular/core';
import type { Bit } from '../../shared/bits/bits';
import { Bits } from '../../shared/bits/bits-art';
import { animalBits, batBits, sunBits } from './ray-animals';
import { type RayFrame, SPEED } from './ray-frame';
import { gateCell, PITCH, type RayLayout } from './ray-layout';
import { CHAINS, GLASS, LIGHT, LOOK, SIGNS } from './ray-look';
import { type Cell, fanOf, type Leg, STEP, type Tint, type Way } from './ray-optics';
import { BEAM } from './ray-beam';
import { reachOf, wallEdge } from './ray-shade';

/** Light goes through the hall at this height, which shows this much higher up. */
const RAISED = BEAM * Math.cos(PITCH);
const FLAT = Math.sin(PITCH);

/** The palace without WebGL: the same things in the same places, drawn flat. */
@Component({
  selector: 'app-ray-scene',
  imports: [Bits],
  template: `
    @let at = layout();
    @let unit = at.unit;
    <svg [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height" aria-hidden="true">
      <rect class="jungle" [attr.width]="at.width" [attr.height]="at.height" />
      @let room = floor();
      <rect
        [attr.x]="room.x - unit * 0.42"
        [attr.y]="room.y - unit * 0.78"
        [attr.width]="room.w + unit * 0.84"
        [attr.height]="room.h + unit * 1.16"
        [attr.rx]="unit * 0.12"
        [attr.fill]="look.wall"
        [attr.stroke]="look.wall2"
        [attr.stroke-width]="unit * 0.05"
      />
      @for (tile of tiles(); track $index) {
        <rect
          [attr.x]="tile.x"
          [attr.y]="tile.y"
          [attr.width]="unit * 0.96"
          [attr.height]="unit * 0.96 * flat"
          [attr.rx]="unit * 0.05"
          [attr.fill]="tile.even ? look.tile : look.tile2"
        />
      }
      <g class="shade" [class.lit]="frame().open || frame().mood !== 'play'">
        <rect [attr.x]="room.x" [attr.y]="room.y" [attr.width]="room.w" [attr.height]="room.h" />
      </g>
      @if (evening()) {
        <path class="wall" [attr.d]="wall" [style.transform]="fallen()" />
      }
      @for (gate of gates(); track $index) {
        <circle [attr.cx]="gate.x" [attr.cy]="gate.y" [attr.r]="unit * 0.34" fill="#7a5a34" />
        <g [class.no]="gate.no" [attr.transform]="gate.at" [appBits]="gate.sun"></g>
      }
      @for (rail of rails(); track $index) {
        <path
          [attr.d]="rail"
          [attr.stroke-width]="unit * 0.34"
          stroke="#8d98a8"
          stroke-linecap="round"
        />
        <path
          [attr.d]="rail"
          [attr.stroke-width]="unit * 0.24"
          stroke="#e9d6ab"
          stroke-linecap="round"
        />
        <path
          [attr.d]="rail"
          [attr.stroke-width]="unit * 0.34"
          [attr.stroke-dasharray]="unit * 0.05 + ' ' + unit * 0.2"
          stroke="#8a5a34"
        />
      }
      @for (chain of chains(); track $index) {
        <path
          [attr.d]="chain.d"
          [attr.stroke]="chain.color"
          [attr.stroke-width]="unit * 0.1"
          [attr.stroke-dasharray]="'0 ' + unit * 0.17"
          stroke-linecap="round"
        />
        @for (end of chain.ends; track $index) {
          <ellipse
            [attr.cx]="end.x"
            [attr.cy]="end.y"
            [attr.rx]="unit * 0.36"
            [attr.ry]="unit * 0.36 * flat"
            [attr.fill]="chain.color"
          />
        }
      }
      @for (ring of rings(); track $index) {
        <ellipse
          class="ring"
          [class.lost]="!!frame().lost"
          [attr.cx]="ring.x"
          [attr.cy]="ring.y"
          [attr.rx]="unit * 0.46"
          [attr.ry]="unit * 0.46 * flat"
        />
      }
      @for (stand of stands(); track $index) {
        <g [attr.transform]="stand.at" stroke="#a86a1f">
          <ellipse rx="0.3" ry="0.25" fill="#fff3cf" stroke-width="0.05" />
          <path d="M-.12 0H.12M0-.1V.1" stroke-width="0.06" />
        </g>
      }
      <g fill="none" stroke-linecap="round">
        @for (lane of lanes(); track lane.key) {
          <g class="lane" [style.--from.s]="lane.from" [style.--long.s]="lane.long">
            <path
              pathLength="1"
              [attr.d]="lane.d"
              [attr.stroke]="lane.color"
              [attr.stroke-width]="unit * 0.26"
              opacity="0.4"
            />
            <path
              pathLength="1"
              [attr.d]="lane.d"
              [attr.stroke]="lane.color"
              [attr.stroke-width]="unit * 0.13"
            />
            <path
              pathLength="1"
              [attr.d]="lane.d"
              stroke="#fffbe8"
              [attr.stroke-width]="unit * 0.055"
            />
          </g>
        }
      </g>
      @for (thing of things(); track thing.key) {
        <g [attr.transform]="thing.at">
          @switch (thing.kind) {
            @case ('mirror') {
              <ellipse cy="0.23" rx="0.22" ry="0.13" [attr.fill]="look.stone2" />
              <path d="M0 .2V.05" [attr.stroke]="look.bronze2" stroke-width="0.1" />
              <g class="mirror" [style.--turn.deg]="thing.turn">
                <rect
                  x="-0.46"
                  y="-0.1"
                  width="0.92"
                  height="0.2"
                  rx="0.08"
                  [attr.fill]="thing.half ? look.silver : look.bronze"
                  [attr.stroke]="thing.half ? '#7d8ca6' : look.bronze2"
                  stroke-width="0.03"
                />
                <rect
                  x="-0.38"
                  y="-0.045"
                  width="0.76"
                  height="0.09"
                  rx="0.04"
                  [attr.fill]="thing.half ? '#a9ecff' : look.face"
                />
              </g>
            }
            @case ('pillar') {
              <path d="M-.36 .3H.36V.18H-.36z" [attr.fill]="look.stone2" />
              <path d="M-.28 .2V-.3H.28V.2z" [attr.fill]="look.stone" />
              <path d="M-.12 .2V-.3M.1 .2V-.3" stroke="#85867c" stroke-width="0.05" />
              <ellipse cy="-0.3" rx="0.31" ry="0.12" [attr.fill]="look.moss" />
            }
            @case ('stone') {
              <path
                d="M-.38 .3Q-.46-.05-.2-.24Q.06-.42 .28-.2Q.46 0 .38 .3z"
                [attr.fill]="look.stone"
                [attr.stroke]="look.stone2"
                stroke-width="0.04"
              />
              <path d="M-.27-.12Q0-.42 .29-.13Q0-.2-.27-.12z" [attr.fill]="look.moss" />
            }
            @case ('prism') {
              <ellipse cy="0.23" rx="0.34" ry="0.16" [attr.fill]="look.stone2" />
              <path
                d="M-.3 0L0-.27L.3 0L0 .25z"
                fill="#f1f7ff"
                stroke="#8fa3c8"
                stroke-width="0.04"
              />
              @for (fan of thing.fans; track $index) {
                @if (fan.sign) {
                  <g [attr.transform]="fan.at">
                    <path
                      [attr.d]="fan.sign"
                      [attr.fill]="fan.color"
                      stroke="#fff"
                      stroke-width="2.5"
                      transform="scale(.017)"
                    />
                  </g>
                } @else {
                  <path
                    [attr.transform]="fan.at"
                    d="M-.12-.1L.02 0L-.12 .1"
                    fill="none"
                    stroke="#e8a51e"
                    stroke-width="0.075"
                    stroke-linecap="round"
                  />
                }
              }
            }
            @case ('glass') {
              <rect
                x="-0.32"
                y="-0.28"
                width="0.64"
                height="0.58"
                rx="0.06"
                [attr.fill]="thing.color"
                fill-opacity="0.72"
                [attr.stroke]="look.bronze2"
                stroke-width="0.07"
              />
              <path [attr.d]="thing.sign" transform="translate(0 .01) scale(.018)" fill="#fff" />
            }
            @case ('crystal') {
              <ellipse cy="0.23" rx="0.22" ry="0.13" [attr.fill]="look.stone2" />
              <path
                class="gem"
                [class.lit]="thing.lit"
                [style.--from.s]="thing.from"
                d="M0-.3L.21 0L0 .3L-.21 0z"
                stroke="#6d4bb0"
                stroke-width="0.04"
              />
            }
            @case ('figure') {
              @if (thing.color) {
                <ellipse cy="0.24" rx="0.44" ry="0.2" [attr.fill]="thing.color" />
              }
              <ellipse cy="0.2" rx="0.38" ry="0.17" [attr.fill]="look.stone" />
              <g [class.no]="thing.no">
                <g
                  class="sleeps"
                  [class.gone]="thing.lit"
                  [style.--from.s]="thing.from"
                  transform="translate(0 .2) scale(.235)"
                >
                  <g [appBits]="thing.asleep"></g>
                </g>
                <g
                  class="wakes"
                  [class.on]="thing.lit"
                  [style.--from.s]="thing.from"
                  transform="translate(0 .2) scale(.235)"
                >
                  <g [appBits]="thing.awake"></g>
                </g>
              </g>
              @if (thing.color) {
                <g transform="translate(.36 .24) scale(.019)">
                  <path
                    [attr.d]="thing.sign"
                    [attr.fill]="thing.color"
                    stroke="#fff"
                    stroke-width="3"
                  />
                </g>
              }
              @if (thing.bat && !thing.lit) {
                <path
                  class="dream"
                  d="M.3-.75h.13l-.13 .14h.13M.5-.98h.17l-.17 .18h.17"
                  fill="none"
                  stroke="#fff"
                  stroke-width="0.045"
                  stroke-linejoin="round"
                />
              }
            }
          }
        </g>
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
    .jungle {
      fill: #2f7a5a;
    }
    .shade {
      fill: #24406a;
      opacity: 0.32;
    }
    .shade.lit {
      opacity: 0.1;
    }
    .wall {
      fill: #14264f;
      opacity: 0.42;
    }
    .ring {
      fill: none;
      stroke: #fff6cf;
      stroke-width: 3;
    }
    .ring.lost {
      stroke: #ff5fae;
      stroke-width: 5;
    }
    .lane path {
      stroke-dasharray: 1.02 2;
    }
    .mirror {
      transform: scaleY(0.84) rotate(var(--turn));
    }
    .gem {
      fill: #8a6cc0;
    }
    .gem.lit {
      fill: #e6d0ff;
    }
    .no {
      opacity: 0.45;
    }
    .wakes,
    .sleeps.gone {
      visibility: hidden;
    }
    .wakes.on {
      visibility: visible;
    }
    @media (prefers-reduced-motion: no-preference) {
      .shade {
        transition: opacity 0.4s;
      }
      .wall {
        transition: transform 1s linear;
      }
      .mirror {
        transition: transform 0.25s cubic-bezier(0.3, 1.5, 0.5, 1);
      }
      .lane path {
        animation: comes var(--long) linear var(--from) backwards;
      }
      .gem.lit {
        transition: fill 0.2s linear var(--from);
      }
      .wakes.on,
      .sleeps.gone {
        transition: visibility 0s linear var(--from);
      }
    }
    @keyframes comes {
      from {
        stroke-dasharray: 0 2;
        opacity: 0;
      }
      1% {
        opacity: 1;
      }
    }
    :host-context(.calm-motion) .shade,
    :host-context(.calm-motion) .wall,
    :host-context(.calm-motion) .mirror,
    :host-context(.calm-motion) .gem.lit,
    :host-context(.calm-motion) .wakes.on,
    :host-context(.calm-motion) .sleeps.gone {
      transition: none;
    }
    :host-context(.calm-motion) .lane path {
      animation: none;
    }
  `,
})
export class RayScene {
  readonly layout = input.required<RayLayout>();
  readonly frame = input.required<RayFrame>();
  /** 0: the sun is high, at 1 it sets: so far the shadow of the wall has come. */
  readonly evening = input(0);
  protected readonly look = LOOK;
  protected readonly wall = `M-60 -22L${wallEdge(22)
    .map(([out, along]) => `${out} ${along.toFixed(3)}`)
    .join('L')}L-60 22z`;
  protected readonly fallen = computed(() => {
    const { width, height, unit } = this.layout();
    const reach = reachOf(this.evening(), width / 2 / unit);
    return `translate(${width / 2 + reach * unit}px, ${height / 2}px) scale(${unit}, ${unit * FLAT})`;
  });
  protected readonly flat = FLAT;

  private raised(cell: Cell) {
    const { place, unit } = this.layout();
    const { x, y } = place(cell);
    return { x, y: y - unit * RAISED };
  }
  protected readonly floor = computed(() => {
    const { cols, rows, unit, place, turned } = this.layout();
    const { x, y } = place({ x: 0, y: 0 });
    void turned;
    return { x: x - unit / 2, y: y - (unit * FLAT) / 2, w: cols * unit, h: rows * unit * FLAT };
  });
  protected readonly tiles = computed(() => {
    const { cols, rows, unit } = this.layout();
    const { x, y } = this.floor();
    return Array.from({ length: cols * rows }, (_, n) => {
      const [col, row] = [n % cols, Math.floor(n / cols)];
      return { x: x + (col + 0.02) * unit, y: y + (row + 0.02) * unit * FLAT, even: (col + row) % 2 > 0 }; // prettier-ignore
    });
  });
  protected readonly gates = computed(() =>
    this.frame().board.suns.map((sun, n) => {
      const { gates, moon, wrong, calls, open } = this.frame();
      const { x: gx, y: gy } = this.raised(gateCell(sun));
      const s = this.layout().unit * 0.17;
      // Where one window is chosen, the others sleep on.
      const look = gates[n] ? (moon ? 'moon' : 'shines') : moon && !open ? 'moon' : 'sleeps';
      return { x: gx, y: gy, at: `translate(${gx} ${gy + s * 2}) scale(${s})`, sun: sunBits(look), no: calls === 'gates' && !gates[n] && wrong.includes(n) }; // prettier-ignore
    }),
  );
  /** The rails some mirrors slide on, and the chains between those that turn together. */
  protected readonly rails = computed(() =>
    this.frame().board.mirrors.flatMap(({ rail }) =>
      rail ? [this.along(rail[0]!, rail.at(-1)!)] : [],
    ),
  );
  protected readonly chains = computed(() => {
    const { mirrors } = this.frame().board;
    return CHAINS.flatMap((color, twin) => {
      const [a, b] = mirrors.filter((one) => one.twin === twin);
      const { place } = this.layout();
      return a && b ? [{ color, d: this.along(a, b), ends: [place(a), place(b)] }] : [];
    });
  });
  private along(a: Cell, b: Cell): string {
    const { place } = this.layout();
    const [from, to] = [place(a), place(b)];
    return `M${from.x} ${from.y}L${to.x} ${to.y}`;
  }
  protected readonly rings = computed(() => {
    const { lost, calls, board, wrong, at } = this.frame();
    const { place } = this.layout();
    if (calls === 'gates')
      return board.suns.flatMap((sun, n) =>
        wrong.includes(n) ? [] : [this.raised(gateCell(sun))],
      );
    const cells: readonly Cell[] = lost ? [lost] : calls === 'mirrors' ? [...(board.kind === 'shade' ? [] : at), ...board.stands] : calls === 'statues' ? board.statues.filter((_, n) => !wrong.includes(n)) : []; // prettier-ignore
    return cells.map(place);
  });
  private readonly spot = (cell: Cell, up = 0) => {
    const { place, unit } = this.layout();
    const { x, y } = place(cell);
    return `translate(${x} ${y - unit * up}) scale(${unit})`;
  };
  protected readonly stands = computed(() =>
    this.frame().board.stands.map((cell) => ({ at: this.spot(cell) })),
  );

  /** Light that is new comes along its way; what was there already stays. */
  protected readonly lanes = linkedSignal<
    { readonly legs: readonly Leg[]; readonly moon: boolean; readonly at: RayLayout; readonly number: number }, // prettier-ignore
    readonly { key: string; d: string; color: string; from: number; long: number }[]
  >({
    source: () => ({ legs: this.frame().legs, moon: this.frame().moon, at: this.layout(), number: this.frame().number }), // prettier-ignore
    computation: ({ legs, moon, number }, before) => {
      const { board } = this.frame();
      const old = new Map(before?.value.map((lane) => [lane.key, lane]));
      const keyOf = ({ from, to, way, light }: Leg) => [number, from.x, from.y, to.x, to.y, way, light].join(' '); // prettier-ignore
      const first = Math.min(...legs.filter((leg) => !old.has(keyOf(leg))).map(({ start }) => start)); // prettier-ignore
      return legs.map((leg) => {
        const key = keyOf(leg);
        const [dx, dy] = STEP[leg.way];
        const outside = ({ x, y }: Cell) => x < 0 || y < 0 || x >= board.cols || y >= board.rows;
        const start = outside(leg.from) ? 0.25 : 0;
        const end = outside(leg.to) ? 0.4 : leg.meets === 'stone' ? 0.3 : 0;
        const from = this.raised({ x: leg.from.x + dx * start, y: leg.from.y + dy * start });
        const to = this.raised({ x: leg.to.x - dx * end, y: leg.to.y - dy * end });
        const cells = Math.abs(leg.to.x - leg.from.x) + Math.abs(leg.to.y - leg.from.y);
        return {
          key,
          d: `M${from.x} ${from.y}L${to.x} ${to.y}`,
          color: moon && leg.light === 'sun' ? LIGHT.moon : LIGHT[leg.light],
          from: old.get(key)?.from ?? (leg.start - first) / SPEED,
          long: cells / SPEED,
        };
      });
    },
  });

  protected readonly things = computed(() => {
    const { board, tilts, put, at, wakeAt, batAt, shineAt, wrong, open } = this.frame();
    const base = { turn: 0, half: false, color: '', sign: '', lit: false, from: 0, no: false, bat: false, asleep: [] as readonly Bit[], awake: [] as readonly Bit[], fans: [] as readonly { at: string; color: string; sign: string }[] }; // prettier-ignore
    const colors = (tint: Tint | null) => tint ? { color: GLASS[tint] as string, sign: SIGNS[tint] as string } : {}; // prettier-ignore
    const when = (far: number | null | undefined) => ({ lit: open && far !== null && far !== undefined, from: (far ?? 0) / SPEED }); // prettier-ignore
    const { turned } = this.layout();
    const beside = (way: Way, by: number) => {
      const [dx, dy] = STEP[way];
      const [x, y] = turned ? [dy, dx] : [dx, dy];
      return { x: x * by, y: y * by * FLAT, turn: (Math.atan2(y, x) * 180) / Math.PI };
    };
    const one = (kind: 'mirror' | 'stone' | 'prism' | 'pillar' | 'glass' | 'crystal' | 'figure', name: string, cell: Cell, more: Partial<typeof base> = {}) => ({ ...base, kind, key: `${kind} ${name}`, y: this.layout().place(cell).y, at: this.spot(cell, kind === 'figure' || kind === 'pillar' || kind === 'stone' ? 0 : RAISED), ...more }); // prettier-ignore
    const mirror = (tilt: string) => (tilt === '/' ? -45 : 45);
    return [
      ...board.mirrors.map(({ half }, n) => one('mirror', `${n}`, at[n]!, { turn: mirror(tilts[n]!), half })), // prettier-ignore
      ...board.stands.flatMap((cell, n) => put[n] ? [put[n] === 'stone' ? one('stone', `${n}`, cell) : one('mirror', `put ${n}`, cell, { turn: mirror(put[n]!) })] : []), // prettier-ignore
      ...(board.prisms ?? []).map((prism, n) => {
        const fans = fanOf(prism).map(({ way, light }) => {
          const { x, y } = beside(way, 0.33);
          return { at: `translate(${x} ${y})`, color: GLASS[light], sign: SIGNS[light] };
        });
        const { x, y, turn } = beside(prism.way, -0.36);
        const way = { at: `translate(${x} ${y}) rotate(${turn})`, color: '', sign: '' };
        return one('prism', `${n}`, prism, { fans: [...fans, way] });
      }),
      ...board.pillars.map((cell, n) => one('pillar', `${n}`, cell)),
      ...board.glasses.map((cell, n) => one('glass', `${n}`, cell, colors(cell.tint))),
      ...board.crystals.map((cell, n) => one('crystal', `${n}`, cell, when(shineAt[n]))),
      ...board.statues.map((cell, n) => one('figure', `${n}`, cell, { ...when(wakeAt[n]), ...colors(cell.tint), no: wrong.includes(n), asleep: animalBits(cell.animal, false), awake: animalBits(cell.animal, true) })), // prettier-ignore
      ...board.bats.map((cell, n) => one('figure', `bat ${n}`, cell, { ...when(batAt[n]), bat: true, asleep: batBits(false), awake: batBits(true) })), // prettier-ignore
    ].sort((a, b) => a.y - b.y);
  });
}
