import { Component, computed, input } from '@angular/core';
import type { PaintFrame } from './paint-frame';
import { type PaintLayout, plotsOf, pointOn, riverLine } from './paint-layout';
import { drumOf, HOUSES, laneOf, LOOK, RAINBOW, roadOf, TWO } from './paint-look';
import type { Point, Street, Town } from './paint-net';
import { dropsAt, frontAt, RIM, shadowOutline } from './paint-shadow';

/** What is drawn on this street three times: an arrow, a star, or a round or square spot. */
function signOf(town: Town, street: number): { readonly d: string; readonly color: string } | null {
  if (town.streets[street]!.oneWay) return { d: 'M-5-7L6 0L-5 7L-2 0z', color: LOOK.ink };
  if (town.last === street)
    return { d: 'M0-7L2-2H7L3 1L5 6L0 3L-5 6L-3 1L-7-2H-2z', color: LOOK.star };
  if (!town.colors) return null;
  const color = town.colors[street]!;
  return { d: color ? 'M0-7L7 0L0 7L-7 0z' : 'M-5 0a5 5 0 1 0 10 0 5 5 0 1 0-10 0', color: TWO[color].sign }; // prettier-ignore
}

/** The town without WebGL: the same streets in the same places, drawn flat. */
@Component({
  selector: 'app-paint-scene',
  template: `
    @let at = layout();
    <svg [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height" aria-hidden="true">
      <rect
        class="ground"
        [attr.width]="at.width"
        [attr.height]="at.height"
        [style.fill]="ground()"
      />
      @if (frame().town.lake) {
        @for (corner of at.corners; track $index) {
          <ellipse
            [attr.cx]="corner.x"
            [attr.cy]="corner.y"
            [attr.rx]="at.unit * 0.38"
            [attr.ry]="at.unit * 0.29"
            [style.fill]="isle()"
            [attr.stroke]="look.shore"
            [attr.stroke-width]="at.unit * 0.03"
          />
        }
      }
      @if (river(); as river) {
        <path
          fill="none"
          [attr.d]="river"
          [attr.stroke]="look.river"
          [attr.stroke-width]="at.unit * 0.34"
        />
      }
      @if (bow(); as bow) {
        @for (arc of bow; track $index) {
          <path
            class="arc"
            [attr.d]="arc.d"
            [attr.stroke]="arc.color"
            [attr.stroke-width]="arc.wide"
          />
        }
      }
      <g fill="none" stroke-linecap="round">
        @for (road of roads(); track $index) {
          @if (road.how === 'there') {
            <path
              [attr.d]="road.d"
              [attr.stroke]="look.kerb"
              [attr.stroke-width]="at.road + at.unit * 0.05"
            />
            <path [attr.d]="road.d" [attr.stroke]="road.color" [attr.stroke-width]="at.road" />
          } @else {
            <path
              [attr.d]="road.d"
              [attr.stroke]="look.works"
              [attr.stroke-width]="at.road * 0.75"
              [attr.stroke-dasharray]="at.unit * 0.08 + ' ' + at.unit * 0.17"
            />
          }
        }
      </g>
      @for (corner of at.corners; track $index) {
        <ellipse
          [attr.cx]="corner.x"
          [attr.cy]="corner.y"
          [attr.rx]="at.plaza"
          [attr.ry]="at.plaza * 0.8"
          [attr.fill]="plaza($index)"
          [attr.stroke]="look.kerb"
          [attr.stroke-width]="at.unit * 0.025"
        />
      }
      <g fill="none" stroke-linecap="round">
        @for (lane of lanes(); track $index) {
          <path
            class="lane"
            pathLength="1"
            [attr.d]="lane.d"
            [attr.stroke]="lane.color"
            [attr.stroke-width]="at.road * lane.wide"
          />
        }
      </g>
      @for (arrow of arrows(); track $index) {
        <path [attr.d]="arrow.d" [attr.fill]="arrow.color" [attr.transform]="arrow.at" />
      }
      @if (things(); as things) {
        @for (spot of things.tunnel; track $index) {
          <g [attr.transform]="spot">
            <path d="M-17 2V-10a17 17 0 0 1 34 0V2" [attr.fill]="look.stone" />
            <path d="M-11 3V-9a11 11 0 0 1 22 0V3a11 6 0 0 1-22 0" [attr.fill]="look.tunnel" />
          </g>
        }
        @if (things.goal; as spot) {
          <g [attr.transform]="spot">
            <path d="M9-2V-46" [attr.stroke]="look.ink" stroke-width="3" />
            <path d="M10-46H40V-26H10z" fill="#fff" [attr.stroke]="look.ink" stroke-width="2" />
            <path d="M10-46h10v10H10zM30-46h10v10H30zM20-36h10v10H20z" [attr.fill]="look.ink" />
          </g>
        }
        @if (things.key; as spot) {
          <g [attr.transform]="spot" stroke="#7a5200" stroke-width="2">
            <path
              fill-rule="evenodd"
              d="M-14-30a9 9 0 1 1 8 13V-17zM-9-26a4 4 0 1 0 8 0 4 4 0 1 0-8 0M3-29H22V-18H17V-24H12V-19H8V-23H3z"
              [attr.fill]="look.key"
            />
          </g>
        }
        @if (things.gate; as gate) {
          <g [attr.transform]="gate">
            <g class="bar" [class.open]="frame().open">
              <path d="M-17-4H17V4H-17z" fill="#fff" stroke="#7a1512" stroke-width="1.500" />
              <path d="M-17-4h7l-3 8h-4zM-4-4h7l-3 8h-7zM9-4h7l-3 8h-7z" fill="#d8302a" />
            </g>
            <circle cx="-17" r="5" [attr.fill]="look.ink" />
            <circle cx="17" r="5" [attr.fill]="look.ink" />
          </g>
        }
      }
      @for (plot of plots(); track $index) {
        <g class="plot" [class.lit]="plot.lit" [attr.transform]="plot.at">
          @if (plot.kind === 'house') {
            <path d="M-20 0V-24H20V0z" [style.fill]="plot.lit ? plot.wall : '#fbfaf5'" />
            <path d="M-26-22L-12-42H12L26-22z" [style.fill]="plot.lit ? plot.roof : '#cfccc3'" />
            <path d="M-5 0V-13H5V0z" [style.fill]="plot.lit ? '#7a4a2a' : '#a5a29a'" />
          } @else {
            <path d="M-3 0V-14H3V0z" [style.fill]="plot.lit ? '#8a5a34' : '#a5a29a'" />
            <circle
              [attr.cy]="plot.kind === 'tree' ? -22 : -8"
              [attr.r]="plot.kind === 'tree' ? 14 : 9"
              [style.fill]="plot.lit ? '#5cb85c' : '#d6d3ca'"
            />
          }
        </g>
      }
      @if (frame().mood === 'play' || frame().mood === 'stuck') {
        @for (n of frame().next; track n) {
          <ellipse
            class="ring"
            [attr.cx]="at.corners[n]!.x"
            [attr.cy]="at.corners[n]!.y"
            [attr.rx]="at.plaza * 1.45"
            [attr.ry]="at.plaza * 1.15"
            [attr.stroke]="look.ring"
          />
        }
      }
      @for (truck of trucks(); track truck.n) {
        <g class="truck" [style.transform]="truck.at">
          <g [attr.transform]="truck.turn">
            <rect x="-34" y="-17" width="50" height="34" rx="10" [attr.fill]="truck.body" />
            <rect
              x="16"
              y="-22"
              width="20"
              height="44"
              rx="7"
              [attr.fill]="truck.paint"
              stroke="#3d3a52"
              stroke-width="2.500"
            />
            <circle
              cx="-10"
              cy="0"
              r="14"
              [attr.fill]="truck.paint"
              stroke="#3d3a52"
              stroke-width="2"
            />
            <circle cx="-3" cy="-10" r="5" fill="#fff" />
            <circle cx="-3" cy="10" r="5" fill="#fff" />
            <circle cx="-1" cy="-10" r="2.400" fill="#1f1b30" />
            <circle cx="-1" cy="10" r="2.400" fill="#1f1b30" />
          </g>
        </g>
      }
      <g class="shadow" [style.transform]="front()">
        <path [attr.d]="shadow().rim" fill="#e9eef8" />
        <path [attr.d]="shadow().core" fill="#c6d0e8" />
      </g>
      @for (drop of drops(); track $index) {
        <path class="drop" [attr.d]="drop" />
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
    .shadow path {
      mix-blend-mode: multiply;
    }
    .drop {
      stroke: #3f8fd4;
      stroke-width: 2.5;
      stroke-linecap: round;
    }
    .ring {
      fill: none;
      stroke-width: 3.5;
    }
    .arc {
      fill: none;
      opacity: 0.8;
    }
    .lane {
      stroke-dasharray: 1.2 2;
    }
    .plot path,
    .plot circle {
      stroke: #0002;
      stroke-width: 1.5;
    }
    .bar {
      transform-origin: -17px 0;
    }
    .bar.open {
      transform: rotate(-78deg);
    }
    @media (prefers-reduced-motion: no-preference) {
      .bar {
        transition: transform 0.4s;
      }
      .truck {
        transition: transform 0.42s linear;
      }
      .shadow {
        transition: transform 0.5s linear;
      }
      .ground,
      .plot path,
      .plot circle {
        transition: fill 0.5s;
      }
      .lane {
        animation: painted 0.42s linear;
      }
    }
    @keyframes painted {
      from {
        stroke-dasharray: 0 2;
      }
    }
    :host-context(.calm-motion) .bar,
    :host-context(.calm-motion) .truck,
    :host-context(.calm-motion) .shadow,
    :host-context(.calm-motion) .ground,
    :host-context(.calm-motion) .plot path,
    :host-context(.calm-motion) .plot circle {
      transition: none;
    }
    :host-context(.calm-motion) .lane {
      animation: none;
    }
  `,
})
export class PaintScene {
  readonly layout = input.required<PaintLayout>();
  readonly frame = input.required<PaintFrame>();
  /** How far the shadow of the rain cloud has come, 0 to 1. */
  readonly cloud = input(0);
  protected readonly look = LOOK;

  protected readonly shadow = computed(() => {
    const { width, height, unit } = this.layout();
    const path = (rim: number) =>
      `M${shadowOutline(width + unit * 2, height, unit, rim)
        .map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`)
        .join('L')}z`;
    return { core: path(0), rim: path(RIM) };
  });
  protected readonly front = computed(() => {
    const { width, unit } = this.layout();
    return `translate(${frontAt(this.cloud(), 0, width, unit).toFixed(1)}px, 0)`;
  });
  protected readonly drops = computed(() => {
    const { width, height, unit } = this.layout();
    const wide = Math.min(width, frontAt(this.cloud(), 0, width, unit));
    return Array.from({ length: dropsAt(this.cloud(), 34) }, (_, n) => {
      const [x, y] = [((n * 0.618) % 1) * wide, ((n * 0.755) % 1) * height];
      return `M${x.toFixed(1)} ${y.toFixed(1)}l-2 11`;
    });
  });

  private readonly glad = computed(() => ['glad', 'party'].includes(this.frame().mood));
  protected readonly ground = computed(() => {
    const { lake } = this.frame().town;
    return this.glad() ? (lake ? LOOK.blue : LOOK.meadow) : lake ? LOOK.lake : LOOK.paper;
  });
  protected readonly isle = computed(() => (this.glad() ? LOOK.isle : LOOK.island));

  /** The curve of a street; without its arch it is a straight line. */
  private path(street: Street, from: number): string {
    const at = this.layout();
    const p = (t: number) => pointOn(at, street, street.a === from ? t : 1 - t);
    const [start, middle, end] = [p(0), p(0.5), p(1)];
    const cx = middle.x * 2 - (start.x + end.x) / 2;
    const cy = middle.y * 2 - (start.y + end.y) / 2;
    return `M${start.x} ${start.y}Q${cx} ${cy} ${end.x} ${end.y}`;
  }
  protected readonly roads = computed(() => {
    const { town, streets } = this.frame();
    return town.streets.flatMap(
      (street, n): readonly { how: string; d: string; color: string }[] => {
        if (streets[n] === 'gone') return [];
        const how = streets[n] === 'plan' && town.choice?.kind === 'close' ? 'fence' : streets[n]!;
        const d = this.path(street, street.a);
        return how === 'fence'
          ? [
              { how: 'there', d, color: LOOK.road },
              { how, d, color: LOOK.works },
            ]
          : [{ how, d, color: roadOf(town, n) }];
      },
    );
  });
  protected readonly lanes = computed(() => {
    const { town, trail, at } = this.frame();
    const count = [0, 0];
    return trail.map((step) => ({
      d: this.path(town.streets[step.street]!, step.from),
      color: laneOf(town, step, count[step.truck]!++, at.length),
      wide: step.over ? 0.6 : 0.94,
    }));
  });
  protected readonly arrows = computed(() => {
    const at = this.layout();
    const { town, streets } = this.frame();
    return town.streets.flatMap((street, n) => {
      const sign = signOf(town, n);
      if (!sign || streets[n] === 'gone') return [];
      return [0.34, 0.5, 0.66].map((t) => {
        const [{ x, y }, next] = [pointOn(at, street, t), pointOn(at, street, t + 0.05)];
        const turn = (Math.atan2(next.y - y, next.x - x) * 180) / Math.PI;
        const way = street.oneWay ? turn : 0;
        return { ...sign, at: `translate(${x} ${y}) rotate(${way}) scale(${at.unit / 100})` };
      });
    });
  });
  /** What stands on the corners and on a street in towns with a rule of their own. */
  protected readonly things = computed(() => {
    const at = this.layout();
    const { town, open } = this.frame();
    const { goal, gate, tunnel } = town;
    if (goal === undefined && !gate && !tunnel) return null;
    const size = `scale(${at.unit / 100})`;
    const on = (corner: number) =>
      `translate(${at.corners[corner]!.x} ${at.corners[corner]!.y}) ${size}`;
    let bar: string | null = null;
    if (gate) {
      const street = town.streets[gate.street]!;
      const [a, middle, b] = [0.45, 0.5, 0.55].map((t) => pointOn(at, street, t)) as [Point, Point, Point]; // prettier-ignore
      const turn = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 90;
      bar = `translate(${middle.x} ${middle.y}) rotate(${turn}) ${size}`;
    }
    return {
      goal: goal === undefined ? null : on(goal),
      key: gate && !open ? on(gate.key) : null,
      gate: bar,
      tunnel: tunnel?.map(on) ?? [],
    };
  });
  protected plaza(corner: number): string {
    const { shops, goal, gate } = this.frame().town;
    if (shops.includes(corner)) return LOOK.shop;
    return goal === corner ? LOOK.ink : gate?.key === corner ? '#ffe9a8' : LOOK.plaza;
  }
  protected readonly river = computed(() => {
    const line = riverLine(this.layout(), this.frame().town);
    return line && `M${line.map(({ x, y }) => `${x} ${y}`).join('L')}`;
  });
  protected readonly plots = computed(() => {
    const at = this.layout();
    const { town, trail, streets } = this.frame();
    const done = new Set(trail.map(({ street }) => street));
    return plotsOf(town, at.turned)
      .map((plot) => {
        const { x, y } = at.place(plot);
        const its = plot.streets.filter((n) => streets[n] === 'there');
        const [wall, roof] = HOUSES[plot.look % HOUSES.length]!;
        const lit = this.glad() || (its.length > 0 && its.every((n) => done.has(n)));
        return { kind: plot.kind, y, at: `translate(${x} ${y + at.unit * 0.1}) scale(${at.unit / 110})`, wall, roof, lit }; // prettier-ignore
      })
      .sort((a, b) => a.y - b.y);
  });
  protected readonly trucks = computed(() => {
    const at = this.layout();
    const { town, trail, at: corners, truck } = this.frame();
    return corners.flatMap((corner, n) => {
      if (corner === null) return [];
      const own = trail.filter((step) => step.truck === n);
      const last = own.at(-1);
      let turn = 0;
      if (last) {
        const street = town.streets[last.street]!;
        const p = (t: number) => pointOn(at, street, street.a === last.from ? t : 1 - t);
        const [a, b] = [p(0.94), p(1)];
        turn = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      }
      const { x, y } = at.corners[corner]!;
      const together = corners.some((other, m) => m !== n && other === corner);
      const aside = together ? at.unit * (n ? 0.19 : -0.19) : 0;
      return [
        {
          n,
          at: `translate(${x + aside}px, ${y}px) scale(${(at.unit / 130).toFixed(3)})`,
          turn: `rotate(${turn.toFixed(1)})`,
          body: n ? '#8f8aa8' : truck,
          paint: drumOf(town, town.colors ? own.length : Math.max(0, own.length - 1), n, corners.length), // prettier-ignore
        },
      ];
    });
  });
  /** The rainbow over a town that was ready before the rain. */
  protected readonly bow = computed(() => {
    if (!this.glad() || this.frame().rains) return null;
    const { width, height, unit } = this.layout();
    const wide = unit * 0.07;
    return RAINBOW.filter((_, n) => n % 2 === 0).map((color, n) => {
      const r = Math.min(width * 0.46, height * 0.7) - n * wide;
      const y = height * 0.86;
      return { color, wide, d: `M${width / 2 - r} ${y}A${r} ${r} 0 0 1 ${width / 2 + r} ${y}` };
    });
  });
}
