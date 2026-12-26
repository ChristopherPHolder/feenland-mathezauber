import { Component, computed, input } from '@angular/core';
import { Bits } from '../../shared/bits/bits-art';
import { SideDogArt, SnowLabels } from './snow-art';
import { BREEDS, FOX } from './snow-breeds';
import { cellsIn, longOf, squaresOf, type ThingId, xOf, yOf } from './snow-field';
import { ropesOf, type SnowFrame } from './snow-frame';
import type { Team } from './snow-game';
import { project, snowLayout, squareSpot, UPRIGHT } from './snow-layout';
import { ARROW, DARK_WOOD, HILLS, ICE, LIGHT, ROPE, SKY, SNOW, TEAM, WOOD } from './snow-looks';
import { arrowBits, thingBits } from './snow-things';
import { mountainBits, tree, VILLAGE } from './snow-village';
import {
  type Bank,
  BANKS,
  bankUp,
  bankWave,
  besideAt,
  driftsAt,
  poleBits,
  POLES,
  STORMY,
  TALL,
} from './snow-drifts';

/** The snowfield without WebGL: the same field at the same place, drawn flat. */
@Component({
  selector: 'app-snow-scene',
  imports: [Bits, SideDogArt, SnowLabels],
  template: `
    @let f = frame();
    @let at = layout();
    <svg [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height" aria-hidden="true">
      <defs>
        <linearGradient id="snow-sky" x2="0" y2="1">
          <stop offset="0" [attr.stop-color]="sky.high" />
          <stop offset="1" [attr.stop-color]="sky.low" />
        </linearGradient>
      </defs>
      <rect [attr.width]="at.width" [attr.height]="at.horizon + 4" fill="url(#snow-sky)" />
      <g [attr.transform]="behind()">
        <g [appBits]="mountains" />
        <rect x="-14" y="-.2" width="28" height=".3" [attr.fill]="hills.near" />
        <g transform="translate(0 -.1)" [appBits]="village" />
      </g>
      @if (snowed(); as one) {
        <rect
          [attr.width]="at.width"
          [attr.height]="at.horizon"
          [attr.fill]="stormy"
          [attr.opacity]="one.gone * 0.55"
        />
        <g [attr.transform]="behind()">
          <g [appBits]="poles" />
          @for (bank of banks; track bank.fill) {
            <path
              class="bank"
              [attr.d]="bank.path"
              [attr.fill]="bank.fill"
              [style.transform]="one.up"
            />
          }
        </g>
      }
      <rect
        [attr.y]="at.horizon"
        [attr.width]="at.width"
        [attr.height]="at.height"
        [attr.fill]="snow.ground"
      />
      <rect
        [attr.y]="path().y"
        [attr.width]="at.width"
        [attr.height]="path().h"
        [attr.fill]="snow.path"
      />
      @if (f.grid.points) {
        <path [attr.d]="lines()" fill="none" [attr.stroke]="snow.line" stroke-width="2.5" />
        <path [attr.d]="axes()" fill="none" [attr.stroke]="snow.line" stroke-width="5" />
      } @else {
        <rect
          [attr.x]="at.left - 3"
          [attr.y]="at.bottom - f.grid.rows * at.high - 3"
          [attr.width]="f.grid.columns * at.cell + 6"
          [attr.height]="f.grid.rows * at.high + 6"
          rx="10"
          [attr.fill]="snow.edge"
        />
      }
      @if (ice(); as one) {
        <path
          [attr.d]="one"
          fill="none"
          [attr.stroke]="iced.deep"
          [attr.stroke-width]="at.cell * 0.5"
        />
        <path
          [attr.d]="one"
          fill="none"
          [attr.stroke]="iced.light"
          [attr.stroke-width]="at.cell * 0.36"
        />
      }
      @for (game of [f.game]; track game) {
        @for (one of squares(); track one.n) {
          <g [attr.transform]="one.at">
            @if (one.open) {
              @if (f.grid.points) {
                <ellipse cx=".5" cy=".5" rx=".37" ry=".37" [attr.fill]="snow.deep" />
              } @else {
                <rect x=".03" y=".03" width=".94" height=".94" rx=".18" [attr.fill]="snow.deep" />
              }
            }
          </g>
        }
        @for (one of things(); track one.key) {
          <g [attr.transform]="one.at"><g class="found" [appBits]="one.bits" /></g>
        }
        @for (one of squares(); track one.n) {
          <g [attr.transform]="one.at">
            <g class="crust" [class.gone]="one.open">
              @if (f.grid.points) {
                <ellipse cx=".5" cy=".52" rx=".33" ry=".3" [attr.fill]="snow.crust" />
                <path
                  d="M.22.66q.28.18.56 0"
                  fill="none"
                  [attr.stroke]="snow.edge"
                  stroke-width=".05"
                />
              } @else {
                <rect x=".03" y=".03" width=".94" height=".94" rx=".18" [attr.fill]="snow.crust" />
                <path
                  d="M.2.84h.6"
                  [attr.stroke]="snow.edge"
                  stroke-width=".06"
                  stroke-linecap="round"
                />
              }
            </g>
            @if (one.glow; as glow) {
              <rect
                class="glows"
                x=".1"
                y=".1"
                width=".8"
                height=".8"
                [attr.rx]="frame().grid.points ? 0.4 : 0.18"
                [attr.fill]="glow"
              />
            }
          </g>
        }
        @for (one of arrows(); track one.n) {
          <g [attr.transform]="one.at"><g [appBits]="arrow" /></g>
        }
      }
      @for (rope of ropes(); track rope) {
        <path [attr.d]="rope" fill="none" [attr.stroke]="colors.rope" stroke-width="4" />
      }
      @for (post of posts(); track post.n) {
        <g [attr.transform]="post.at">
          <rect x="-.12" y="-.62" width=".24" height=".7" rx=".08" [attr.fill]="colors.wood" />
          <ellipse cx="0" cy="-.62" rx=".17" ry=".09" fill="#fff" />
        </g>
      }
      @for (one of trees(); track one.n) {
        <g [attr.transform]="one.at"><g [appBits]="pine" /></g>
      }
      @if (flag(); as one) {
        <g [attr.transform]="one">
          <path
            d="M0 .2V-.86"
            [attr.stroke]="colors.dark"
            stroke-width=".09"
            stroke-linecap="round"
          />
          <path d="M.03-.84L.66-.6.03-.34z" [attr.fill]="colors.flag" />
        </g>
      }
      @if (mark(); as one) {
        <g [attr.transform]="one">
          <path
            d="M0 .1V-.36"
            [attr.stroke]="colors.dark"
            stroke-width=".09"
            stroke-linecap="round"
          />
          <circle
            cx="0"
            cy="-.44"
            r=".14"
            fill="#ffd84a"
            [attr.stroke]="colors.dark"
            stroke-width=".03"
          />
        </g>
      }
      @if (snowed(); as one) {
        @for (pole of one.poles; track $index) {
          <path
            [attr.d]="pole.line"
            stroke="#e03e52"
            [attr.stroke-width]="at.cell * 0.2"
            fill="none"
          />
          <path
            [attr.d]="pole.line"
            stroke="#fff"
            [attr.stroke-width]="at.cell * 0.2"
            [attr.stroke-dasharray]="'0 ' + pole.stripe + ' ' + pole.stripe + ' 0'"
            fill="none"
          />
        }
        @for (drift of one.drifts; track $index) {
          <path
            [attr.d]="drift"
            [attr.fill]="snow.crust"
            [attr.stroke]="snow.edge"
            stroke-width="2"
          />
        }
        @for (flake of one.flakes; track $index) {
          <circle
            class="flake"
            [attr.cx]="flake.x"
            [attr.cy]="flake.y"
            [attr.r]="flake.r"
            fill="#fff"
            [style.animation-delay.s]="flake.late"
          />
        }
      }
      @for (dog of dogs(); track dog.team) {
        <g class="along" [class.back]="!dog.away" [style.transform]="'translateX(' + dog.x + 'px)'">
          <g class="up" [class.back]="!dog.away" [style.transform]="'translateY(' + dog.y + 'px)'">
            <g [attr.transform]="dog.size">
              <g [appSideDog]="dog.id" [class.runs]="dog.away" />
            </g>
          </g>
        </g>
      }
    </svg>
    @if (labels()) {
      <app-snow-labels [at]="at" [frame]="f" />
    }
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      width: 100%;
      height: 100%;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    app-snow-labels {
      position: absolute;
      inset: 0;
    }
    .crust.gone {
      opacity: 0;
    }
    .glows {
      opacity: 0.6;
    }
    @media (prefers-reduced-motion: no-preference) {
      .crust {
        transition: opacity 0.35s ease-in;
      }
      .glows {
        animation: glows 0.7s ease-in-out infinite alternate;
      }
      .bank {
        transition: transform 1s linear;
      }
      .flake {
        animation: falls 3s linear infinite;
      }
      /* Along the letters first, and then up; home the other way round, once the hole was seen. */
      .along {
        transition: transform 0.5s linear;
      }
      .up {
        transition: transform 0.5s linear 0.5s;
      }
      .up.back {
        transition: transform 0.4s ease-in-out 0.6s;
      }
      .along.back {
        transition: transform 0.4s ease-in-out 1s;
      }
    }
    @keyframes falls {
      from {
        transform: translate(-14px, -60px);
        opacity: 0;
      }
      20%,
      80% {
        opacity: 1;
      }
      to {
        transform: translate(14px, 60px);
        opacity: 0;
      }
    }
    @keyframes glows {
      from {
        opacity: 0.35;
      }
      to {
        opacity: 0.8;
      }
    }
    :host-context(.calm-motion) .flake {
      display: none;
    }
    :host-context(.calm-motion) .bank,
    :host-context(.calm-motion) .crust,
    :host-context(.calm-motion) .glows,
    :host-context(.calm-motion) .along,
    :host-context(.calm-motion) .up {
      transition: none;
      animation: none;
    }
  `,
})
export class SnowScene {
  readonly frame = input.required<SnowFrame>();
  readonly timed = input(false);
  /** There is a clock, wherever its track runs. */
  readonly clock = input(false);
  readonly width = input(0);
  readonly height = input(0);
  /** The game lays the letters over the 3D world and this scene alike; the film needs its own. */
  readonly labels = input(false);
  protected readonly sky = SKY;
  protected readonly hills = HILLS;
  protected readonly snow = SNOW;
  protected readonly colors = { rope: ROPE, wood: WOOD, dark: DARK_WOOD, flag: TEAM.me };
  protected readonly iced = ICE;
  protected readonly pine = tree(0, 1);
  protected readonly mountains = mountainBits();
  protected readonly village = VILLAGE;
  protected readonly stormy = STORMY;
  protected readonly poles = POLES.flatMap(poleBits);
  protected readonly banks = BANKS.map((bank, n) => ({
    path: bankPath(bank),
    fill: n ? '#ffffff' : '#cddcf2',
  }));
  protected readonly arrow = arrowBits(ARROW);

  protected readonly layout = computed(() =>
    snowLayout(this.width(), this.height(), this.frame().grid, {
      timed: this.timed(),
      edge: !!this.frame().edge,
    }),
  );
  protected readonly behind = computed(() => {
    const { width, horizon } = this.layout();
    return `translate(${width / 2} ${horizon + 1}) scale(${Math.max(60, horizon)})`;
  });
  protected readonly path = computed(() => {
    const at = this.layout();
    return { y: project(at, 0, at.lane + 0.42).y, h: at.high * 0.94 };
  });
  /** What the snow has covered as far as the time has run; nothing at all without a clock. */
  protected readonly snowed = computed(() => {
    if (!this.clock()) return null;
    const at = this.layout();
    const { near, grid } = this.frame();
    const gone = near ?? 0;
    return {
      gone,
      up: `translateY(${-bankUp(gone)}px)`,
      poles: besideAt(at, grid).map((one) => {
        const { x, y } = project(at, one.x, one.y);
        const tall = TALL * at.cell * UPRIGHT;
        return { line: `M${x} ${y}v${-tall}`, stripe: tall / 7 };
      }),
      drifts: driftsAt(at, grid, gone).map(({ x, y, wide, high }) => {
        const place = project(at, x, y);
        const rx = wide * at.cell;
        const ry = Math.max(1, high * at.cell * UPRIGHT);
        // A heap on the ground: high at the back, and nearly flat in front.
        return `M${place.x - rx} ${place.y}a${rx} ${ry} 0 0 1 ${2 * rx} 0a${rx} ${rx * 0.3} 0 0 1 ${-2 * rx} 0z`;
      }),
      flakes: Array.from({ length: Math.round(gone * 60) }, (_, n) => ({
        x: ((n * 0.618) % 1) * at.width,
        y: ((n * 0.377) % 1) * at.height,
        r: 2 + (n % 3) * 0.8,
        late: -(n * 0.71) % 3,
      })),
    };
  });
  protected readonly lines = computed(() => {
    const at = this.layout();
    const { columns, rows } = this.frame().grid;
    const to = (x: number, y: number) => {
      const spot = project(at, x, y);
      return `${spot.x} ${spot.y}`;
    };
    return [
      ...Array.from(
        { length: columns },
        (_, x) => `M${to(x + 0.5, 0.2)}L${to(x + 0.5, rows - 0.1)}`,
      ),
      ...Array.from(
        { length: rows },
        (_, y) => `M${to(0.2, y + 0.5)}L${to(columns - 0.1, y + 0.5)}`,
      ),
    ].join('');
  });
  protected readonly axes = computed(() => {
    const at = this.layout();
    const { columns, rows } = this.frame().grid;
    const [low, right, top] = [
      project(at, 0.5, 0.5),
      project(at, columns, 0.5),
      project(at, 0.5, rows),
    ];
    return `M${top.x - 6} ${top.y + 8}l6 -8 6 8M${top.x} ${top.y}L${low.x} ${low.y}L${right.x} ${right.y}m-8 -6l8 6 -8 6`;
  });
  private spot(n: number) {
    const at = this.layout();
    const { x, y } = squareSpot(at, this.frame().grid, n);
    return `translate(${x} ${y}) scale(${at.cell} ${at.high})`;
  }
  /** Where something stands: the middle of its square. */
  private stands(n: number) {
    const at = this.layout();
    const { grid } = this.frame();
    const { x, y } = project(at, xOf(grid, n) + 0.5, yOf(grid, n) + 0.4);
    return `translate(${x} ${y}) scale(${at.cell})`;
  }
  protected readonly squares = computed(() => {
    const { grid, holes, help, mark, cursor, mood } = this.frame();
    const open = new Set(holes.map(({ n }) => n));
    const lit = new Set(mood === 'play' ? help?.squares : []);
    return cellsIn(grid).map((n) => ({
      n,
      at: this.spot(n),
      open: open.has(n),
      glow: lit.has(n)
        ? LIGHT.help
        : mood === 'play' && (cursor === n || mark === n)
          ? LIGHT.cursor
          : null,
    }));
  });
  protected readonly things = computed(() => {
    const { grid, holes, things, finds } = this.frame();
    const open = new Set(holes.map(({ n }) => n));
    const draw = (id: ThingId, n: number, up: boolean) => ({
      key: `${id} ${n}`,
      at: `${this.spot(n)}${up ? ' translate(0 1) rotate(-90)' : ''}`,
      bits: thingBits(id),
    });
    return [
      ...things
        .filter((thing) => squaresOf(grid, thing).some((n) => open.has(n)))
        .map(({ id, at, up }) => draw(id, at, up && longOf(id) > 1)),
      ...finds.map(({ n, id }) => draw(id, n, false)),
    ];
  });
  protected readonly arrows = computed(() => {
    const { holes, mood } = this.frame();
    if (mood !== 'play') return [];
    return holes
      .filter(({ nose }) => nose)
      .map(({ n, nose }) => {
        const turn = (-Math.atan2(nose!.y, nose!.x) * 180) / Math.PI;
        return { n, at: `${this.spot(n)} rotate(${turn} .5 .5)` };
      });
  });
  protected readonly posts = computed(() => {
    const { poles, post } = this.frame();
    return (post === null ? poles : [...poles, post]).map((n) => ({ n, at: this.stands(n) }));
  });
  protected readonly ropes = computed(() => {
    const at = this.layout();
    const { grid } = this.frame();
    return ropesOf(this.frame()).map((pair) => {
      const [from, to] = pair.map((n) => project(at, xOf(grid, n) + 0.5, yOf(grid, n) + 0.75));
      return `M${from!.x} ${from!.y}L${to!.x} ${to!.y}`;
    });
  });
  /** The frozen stream runs over the edge of the field on both sides. */
  protected readonly ice = computed(() => {
    const at = this.layout();
    const { grid, axis } = this.frame();
    if (!axis) return null;
    const on = axis.at + 0.5;
    const [from, to] =
      axis.way === 'column'
        ? [project(at, on, 0.1), project(at, on, grid.rows)]
        : [project(at, 0.1, on), project(at, grid.columns, on)];
    return `M${from.x} ${from.y}L${to.x} ${to.y}`;
  });
  /** The trees at the back first. */
  protected readonly trees = computed(() =>
    [...this.frame().trees]
      .sort((a, b) => b - a)
      .map((n) => ({ n, at: `${this.stands(n)} translate(0 .18) scale(.78)` })),
  );
  protected readonly flag = computed(() => {
    const { flag } = this.frame();
    return flag === null ? null : this.stands(flag);
  });
  protected readonly mark = computed(() => {
    const { mark } = this.frame();
    return mark === null ? null : this.stands(mark);
  });
  protected readonly dogs = computed(() => {
    const at = this.layout();
    const { grid, trip, dog, fox } = this.frame();
    const one = (team: Team) => {
      const away = trip?.by === team;
      const mine = team === 'me';
      const x = away ? xOf(grid, trip.to) + 0.5 : mine ? at.home + 0.35 : at.den - 0.1;
      const y = away ? yOf(grid, trip.to) + 0.12 : at.lane - 0.3;
      const size = at.cell * 0.98 * (mine ? BREEDS[dog] : FOX).size;
      return {
        team,
        id: mine ? dog : ('fox' as const),
        away,
        ...project(at, x, y),
        size: `scale(${mine ? size : -size} ${size})`,
      };
    };
    return fox ? [one('fox'), one('me')] : [one('me')];
  });
}
function bankPath(bank: Bank): string {
  let path = 'M-14 .02';
  for (let x = -14; x <= 14.01; x += 0.1)
    path += `L${x.toFixed(1)} ${(-bankWave(bank, x)).toFixed(3)}`;
  return path + 'L14 .02V.3H-14z';
}
