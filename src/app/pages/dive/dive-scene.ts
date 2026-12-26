import { Component, computed, input } from '@angular/core';
import { DiveCreature } from './dive-creature';
import { gathers, type DiveFrame } from './dive-frame';
import {
  boatPlace,
  boatSize,
  creaturePlace,
  depthY,
  layoutFor,
  swimmerPlace,
  wayPlace,
  WHALE_AWAY,
  whalePlace,
} from './dive-layout';
import { sunAt, waterAt } from './dive-light';

/**
 * The same water as the 3D world, as a flat picture: for devices without WebGL, and for the film
 * on the level card.
 */
@Component({
  selector: 'app-dive-scene',
  imports: [DiveCreature],
  template: `
    <svg [attr.viewBox]="'0 0 ' + at().width + ' ' + at().height" aria-hidden="true">
      <defs>
        <linearGradient [attr.id]="water" x1="0" y1="0" x2="0" y2="1">
          @for (stop of colors(); track $index) {
            <stop [attr.offset]="$index / 4" [attr.stop-color]="stop" />
          }
        </linearGradient>
      </defs>
      <rect
        [attr.width]="at().width"
        [attr.height]="at().height"
        [attr.fill]="'url(#' + water + ')'"
      />
      @if (light().surface; as wave) {
        <path [attr.d]="wave" fill="#c9f3fb" opacity=".85" />
      }
      @for (ray of light().rays; track $index) {
        <path [attr.d]="ray" fill="#fff" [attr.opacity]="0.14 * light().sun" />
      }
      @if (light().floor; as floor) {
        <path [attr.d]="floor" fill="#6d5a86" />
      }
      @for (rock of rocks(); track $index) {
        <path [attr.d]="rock" fill="#101a3f" opacity=".28" />
      }
      @for (bubble of bubbles(); track $index) {
        <circle
          [attr.cx]="bubble.x"
          [attr.cy]="bubble.y"
          [attr.r]="bubble.r"
          fill="none"
          stroke="#dff8ff"
          stroke-opacity=".5"
          stroke-width="1.500"
        />
      }
      <!-- The whale brings the bubble as the time runs out -->
      <g class="whale" [style.transform]="visitor().whale" [style.opacity]="visitor().seen">
        <path d="M86-6Q98-10 102-28Q112-24 110-8Q118 2 108 14Q98 10 86 2z" fill="#3a73b4" />
        <path d="M0 2Q4-26 42-26Q76-24 92-6Q84 20 44 22Q6 22 0 2z" fill="#4f8fd0" />
        <path d="M1 6Q28 14 62 14Q52 22 40 22Q8 22 1 6z" fill="#e8f4ff" />
        <path d="M36 14q4 16 16 16 2-10-4-17z" fill="#3a73b4" />
        <path d="M3 6q10 6 20 0" fill="none" stroke="#274f80" stroke-width="1.6" />
        <circle cx="20" cy="-4" r="3.4" fill="#1c2440" />
        <circle cx="19" cy="-5.400" r="1.100" fill="#fff" />
        @if (popped()) {
          <text x="26" y="-34" fill="#fff2a8" font-size="20">♪</text>
          <text x="44" y="-44" fill="#ffd0e6" font-size="24">♫</text>
        }
      </g>
      @if (!popped()) {
        <g class="whale" [style.transform]="visitor().bubble" [style.opacity]="visitor().seen">
          <circle r="10" fill="#d8f6ff" fill-opacity=".45" stroke="#fff" />
          <path d="M-6-3q1.500-4 5-4.500" fill="none" stroke="#fff" stroke-width="1.600" />
        </g>
      }
      <!-- The depth rope -->
      <path [attr.d]="line()" stroke="#f5dfae" stroke-width="5" stroke-linecap="round" />
      @for (mark of marks(); track mark.at) {
        <path [attr.d]="mark.d" [attr.stroke]="mark.color" [attr.stroke-width]="mark.width" />
      }
      @if (way(); as way) {
        <path
          [attr.d]="way.line"
          stroke="#ff86b2"
          [attr.stroke-width]="8 * k()"
          stroke-linecap="round"
          [attr.stroke-dasharray]="0.1 + ' ' + 10 * k()"
        />
        <path
          [attr.d]="way.tip"
          fill="#ff86b2"
          stroke="#ff86b2"
          stroke-width="3"
          stroke-linejoin="round"
        />
      }
      @for (station of stations(); track station.at) {
        <g [attr.transform]="'translate(' + station.x + ' ' + station.y + ') scale(' + k() + ')'">
          @if (station.lit) {
            <circle r="34" fill="#ffe27a" opacity=".4" />
          }
          <path
            d="M-17 7a17 17 0 0 1 34 0z"
            [attr.fill]="station.lit ? '#ffe27a' : station.wanted ? '#ffa9c8' : '#9fd8ea'"
          />
          <rect x="-20" y="6" width="40" height="8" rx="4" fill="#e8573f" />
          <path d="M-5 6v-7a5 5 0 0 1 10 0v7z" fill="#14436e" />
        </g>
      }
      @if (truth(); as y) {
        <g [attr.transform]="'translate(' + at().rope.x + ' ' + y + ') scale(' + k() + ')'">
          <path d="M0 0h26" stroke="#8a5a34" stroke-width="4" />
          <path d="M26-14l20 7-20 7z" fill="#ffd257" stroke="#8a5a34" stroke-width="2" />
        </g>
      }
      <!-- The light of the boat, and who it finds -->
      @if (frame().mood === 'happy' && !many()) {
        <path [attr.d]="beam()" fill="#fff3b0" opacity=".34" />
      }
      @if (animal(); as one) {
        <g
          [attr.transform]="
            'translate(' +
            one.x +
            ' ' +
            one.y +
            ') scale(' +
            k() * (frame().special ? 1.9 : 1.5) +
            ')'
          "
          [class.hidden]="frame().mood !== 'happy'"
        >
          <g [appDiveCreature]="frame().creature" />
        </g>
        @if (frame().mood !== 'happy') {
          <circle [attr.cx]="one.x - k() * 16" [attr.cy]="one.y - 4" r="3" fill="#ffe98a" />
          <circle [attr.cx]="one.x - k() * 2" [attr.cy]="one.y - 4" r="3" fill="#ffe98a" />
        }
      }
      @for (one of swimmers(); track one.id) {
        <g [attr.transform]="'translate(' + one.x + ' ' + one.y + ') scale(' + k() * 0.92 + ')'">
          <g [appDiveCreature]="one.id" />
        </g>
      }
      <!-- The boat with Okta -->
      <g [attr.transform]="boat()">
        @if (!many() && frame().boat !== null) {
          <path d="M-70 0H-38" stroke="#5d3a1f" stroke-width="5" />
          <circle cx="-72" r="6" fill="#e8573f" />
        }
        <path d="M-6-25v-18h14" fill="none" stroke="#5a4a2a" stroke-width="5" />
        <path d="M-20-20v-12q0-4 4-4h20q4 0 4 4v12z" fill="#ffd257" />
        <path d="M-40 0L-56-14V14z" fill="#e8573f" />
        <ellipse rx="42" ry="25" fill="#ffc22e" />
        <path d="M-40 8Q0 34 40 8Q28 25 0 25T-40 8z" fill="#e89a1a" />
        <circle cx="14" cy="-2" r="16" fill="#dff6ff" stroke="#a5670a" stroke-width="4" />
        <path d="M4 8q1-19 10-19t10 19q-5-4-10 0-5-4-10 0z" fill="#e0567f" />
        <circle cx="11" cy="-3" r="2" fill="#1d1a33" />
        <circle cx="18" cy="-3" r="2" fill="#1d1a33" />
        @if (frame().mood === 'oops') {
          <circle cx="14.500" cy="3" r="2" fill="#1d1a33" />
        } @else {
          <path d="M12 2q2.500 2.500 5 0" fill="none" stroke="#1d1a33" stroke-width="1.500" />
        }
        <circle cx="-16" cy="-2" r="7" fill="#dff6ff" stroke="#a5670a" stroke-width="3" />
        <path d="M38-6h8v12h-8z" fill="#5a4a2a" />
      </g>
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
    }
    .whale {
      transition: transform 0.3s linear;
    }
    :host-context(.calm-motion) .whale {
      transition: none;
    }
    @media (prefers-reduced-motion: reduce) {
      .whale {
        transition: none;
      }
    }
    .hidden {
      filter: brightness(0);
      opacity: 0.35;
    }
  `,
})
export class DiveScene {
  readonly frame = input.required<DiveFrame>();
  readonly width = input(0);
  readonly height = input(0);
  readonly timed = input(false);
  /** How far the whale with the bubble has come, 0 to 1, and whether it has popped. */
  readonly whale = input<number | null>(null);
  readonly popped = input(false);
  /** Two scenes on one page need gradients of their own. */
  private static count = 0;
  protected readonly water = `dive-water-${DiveScene.count++}`;

  protected readonly at = computed(() => layoutFor(this.width(), this.height(), this.timed()));
  /** The drawings are made for a unit of 34. */
  protected readonly k = computed(() => this.at().unit / 34);

  /** How deep the top and the bottom of the picture are, as shares of the sea. */
  private readonly span = computed(() => {
    const { rope, sea } = this.frame();
    return [rope.from / sea, rope.to / sea] as const;
  });
  protected readonly colors = computed(() => {
    const [from, to] = this.span();
    return [0, 1, 2, 3, 4].map((n) => waterAt(from + ((to - from) * n) / 4));
  });
  protected readonly light = computed(() => {
    const [from, to] = this.span();
    const { width, height, rope } = this.at();
    const top = rope.top - 6;
    const waves = Array.from(
      { length: Math.ceil(width / 40) },
      (_, n) => `q10 ${n % 2 ? 9 : -9} 20 0t20 0`,
    ).join('');
    return {
      sun: sunAt(from),
      surface: from === 0 ? `M0 0V${top}${waves}V0z` : null,
      rays: sunAt(from)
        ? [0.15, 0.45, 0.8].map(
            (x) => `M${width * x} 0l${width * 0.1} 0l${width * 0.12} ${height}h${-width * 0.2}z`,
          )
        : [],
      floor:
        to === 1
          ? `M0 ${height}V${rope.bottom + 8}Q${width * 0.2} ${rope.bottom - 6} ${width * 0.45} ${rope.bottom + 10}T${width} ${rope.bottom}V${height}z`
          : null,
    };
  });
  protected readonly visitor = computed(() => {
    const at = this.at();
    const place = whalePlace(
      at,
      boatPlace(at, this.frame()),
      this.whale() ?? WHALE_AWAY + 0.01,
      this.popped() ? 1 : 0,
    );
    // The drawing is 110 long.
    const size = place.long / 110;
    const r = place.bubble;
    return {
      seen: this.whale() === null ? 0 : 0.55 + 0.45 * place.near,
      whale: `translate(${place.x}px, ${place.y}px) scale(${size})`,
      bubble: `translate(${place.x - r * 0.9}px, ${place.y}px) scale(${r / 10})`,
    };
  });
  protected readonly rocks = computed(() => {
    const { width, height, unit } = this.at();
    return [
      `M${width} ${height * 0.2}q${-unit} ${unit} ${-unit * 0.6} ${height * 0.3}T${width - unit * 0.8} ${height}H${width}z`,
      `M0 ${height * 0.45}q${unit * 0.9} ${unit} ${unit * 0.4} ${height * 0.3}T${unit * 0.7} ${height}H0z`,
    ];
  });
  protected readonly bubbles = computed(() => {
    const { width, height } = this.at();
    return Array.from({ length: 12 }, (_, n) => ({
      x: width * ((n * 0.618 + 0.1) % 1),
      y: height * ((n * 0.377 + 0.2) % 1),
      r: 2 + (n % 4) * 1.6,
    }));
  });

  protected readonly line = computed(() => {
    const { x, top, bottom } = this.at().rope;
    return `M${x} ${top}V${bottom}`;
  });
  protected readonly marks = computed(() => {
    const at = this.at();
    const { marks, rope } = this.frame();
    return marks.map((mark) => {
      const half = at.unit * [0.2, 0.32, 0.46][mark.size]!;
      return {
        at: mark.at,
        d: `M${at.rope.x - half} ${depthY(at, rope, mark.at)}h${half * 2}`,
        color: mark.size === 2 ? '#ffd257' : '#fff3d6',
        width: [3, 4, 6][mark.size],
      };
    });
  });
  protected readonly stations = computed(() => {
    const at = this.at();
    const { stations, rope } = this.frame();
    return stations.map((one) => ({ ...one, x: at.rope.x, y: depthY(at, rope, one.at) }));
  });
  protected readonly way = computed(() => {
    const { way, rope } = this.frame();
    if (!way) return null;
    const { unit } = this.at();
    const { x, from, to } = wayPlace(this.at(), rope, way);
    const by = Math.sign(to - from) * unit * 0.34;
    return {
      line: `M${x} ${from}V${to - by * 1.6}`,
      tip: `M${x} ${to}l${-unit * 0.22} ${-by}h${unit * 0.44}z`,
    };
  });
  /** Several animals, and the boat makes room for them. */
  protected readonly many = computed(() => gathers(this.frame().kind));
  protected readonly truth = computed(() => {
    const { truth, rope } = this.frame();
    return truth === null ? null : depthY(this.at(), rope, truth);
  });

  protected readonly animal = computed(() => {
    const frame = this.frame();
    // The animals of an order are the find themselves.
    if (this.many()) return null;
    return creaturePlace(this.at(), frame);
  });
  protected readonly swimmers = computed(() => {
    const { swimmers, rope } = this.frame();
    return swimmers.map((one, n) => ({
      ...one,
      ...swimmerPlace(this.at(), rope, swimmers, n),
    }));
  });
  protected readonly beam = computed(() => {
    const at = this.at();
    const boat = boatPlace(at, this.frame());
    const { x, y } = creaturePlace(at, this.frame());
    const from = boat.x + at.unit * 1.3;
    const far = x + at.unit * 2.4;
    return `M${from} ${boat.y - 4}L${far} ${y - at.unit * 2}V${y + at.unit * 2}L${from} ${boat.y + 4}z`;
  });
  protected readonly boat = computed(() => {
    const frame = this.frame();
    const { x, y } = boatPlace(this.at(), frame);
    const lean = frame.mood === 'oops' ? ' rotate(-9)' : '';
    return `translate(${x} ${y}) scale(${this.k() * boatSize(frame)})${lean}`;
  });
}
