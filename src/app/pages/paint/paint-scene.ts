import { Component, computed, input } from '@angular/core';
import type { PaintFrame } from './paint-frame';
import { type PaintLayout, plotsOf, pointOn } from './paint-layout';
import { HOUSES, LOOK, paintOf, RAINBOW } from './paint-look';
import type { Street } from './paint-net';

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
            <path [attr.d]="road.d" [attr.stroke]="look.road" [attr.stroke-width]="at.road" />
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
          [attr.fill]="frame().town.shops.includes($index) ? look.shop : look.plaza"
          [attr.stroke]="look.kerb"
          [attr.stroke-width]="at.unit * 0.025"
        />
      }
      <g fill="none" stroke-linecap="round">
        @for (lane of lanes(); track lane.street) {
          <path
            class="lane"
            pathLength="1"
            [attr.d]="lane.d"
            [attr.stroke]="lane.color"
            [attr.stroke-width]="at.road * 0.94"
          />
        }
      </g>
      @for (arrow of arrows(); track $index) {
        <path d="M-5-7L6 0L-5 7L-2 0z" [attr.fill]="look.ink" [attr.transform]="arrow" />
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
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
      height: 100%;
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
    @media (prefers-reduced-motion: no-preference) {
      .truck {
        transition: transform 0.42s linear;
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
    :host-context(.calm-motion) .truck,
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
  protected readonly look = LOOK;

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
    return town.streets.flatMap((street, n) => {
      if (streets[n] === 'gone') return [];
      const how = streets[n] === 'plan' && town.choice?.kind === 'close' ? 'fence' : streets[n]!;
      const d = this.path(street, street.a);
      return how === 'fence'
        ? [
            { how: 'there', d },
            { how, d },
          ]
        : [{ how, d }];
    });
  });
  protected readonly lanes = computed(() => {
    const { town, trail, at } = this.frame();
    const count = [0, 0];
    return trail.map(({ street, truck, from }) => ({
      street,
      d: this.path(town.streets[street]!, from),
      color: paintOf(count[truck]!++, truck, at.length),
    }));
  });
  protected readonly arrows = computed(() => {
    const at = this.layout();
    const { town, streets } = this.frame();
    return town.streets.flatMap((street, n) => {
      if (!street.oneWay || streets[n] === 'gone') return [];
      return [0.34, 0.5, 0.66].map((t) => {
        const [{ x, y }, next] = [pointOn(at, street, t), pointOn(at, street, t + 0.05)];
        const turn = (Math.atan2(next.y - y, next.x - x) * 180) / Math.PI;
        return `translate(${x} ${y}) rotate(${turn}) scale(${at.unit / 100})`;
      });
    });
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
          paint: paintOf(Math.max(0, own.length - 1), n, corners.length),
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
