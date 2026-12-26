import { Component, computed, input } from '@angular/core';
import { Bits } from '../../shared/bits/bits-art';
import { type Figure, figureOf, GADGETS, rustOn } from './robots-figure';
import {
  HOLE,
  HOLE_EDGE,
  HOLE_LINE,
  INK,
  LAMP,
  MIRROR,
  PART_COLORS,
  PICTURE,
  PICTURE_SIZE,
  robotLook,
  RUST,
} from './robots-looks';
import {
  cellsOf,
  extentOf,
  outlineOf,
  type Part,
  type Pose,
  poseCells,
  STRAIGHT,
} from './robots-parts';
import { type Belly, bellyOf } from './robots-solver';

/** One part, turned and flipped, round the middle of its own box. One unit is one square. */
@Component({
  selector: 'g[appRobotPart]',
  imports: [Bits],
  template: `
    <svg:g class="flip" [style.transform]="'scaleX(' + (pose().mirror ? -1 : 1) + ')'">
      <svg:g class="turn" [style.transform]="'rotate(' + pose().turn * 90 + 'deg)'">
        <svg:g [attr.transform]="shift()">
          <svg:path [attr.d]="edge()" [attr.fill]="ink" opacity=".55" />
          <svg:path [attr.d]="plate()" [attr.fill]="color()" />
          <svg:path [attr.d]="shine()" fill="none" stroke="#fff" stroke-width=".05" opacity=".5" />
          @if (rusty()) {
            <svg:g [appBits]="rust()" />
          }
          <svg:g [appBits]="gadgets()" />
        </svg:g>
      </svg:g>
    </svg:g>
  `,
  styles: `
    @media (prefers-reduced-motion: no-preference) {
      .turn,
      .flip {
        transition: transform 0.22s ease-out;
      }
    }
    :host-context(.calm-motion) .turn,
    :host-context(.calm-motion) .flip {
      transition: none;
    }
  `,
})
export class RobotPart {
  readonly part = input.required<Part>({ alias: 'appRobotPart' });
  readonly pose = input<Pose>(STRAIGHT);
  readonly rusty = input<boolean | undefined>(false);
  protected readonly ink = INK;
  private readonly cells = computed(() => poseCells(this.part(), STRAIGHT));
  protected readonly shift = computed(() => {
    const { width, height } = extentOf(this.cells());
    return `translate(${-width / 2} ${-height / 2})`;
  });
  protected readonly edge = computed(() => outlineOf(this.cells(), 0.015, 0.2));
  protected readonly plate = computed(() => outlineOf(this.cells(), 0.06, 0.18));
  protected readonly shine = computed(() => outlineOf(this.cells(), 0.13, 0.14));
  protected readonly color = computed(() => (this.rusty() ? RUST.base : PART_COLORS[this.part()]));
  protected readonly rust = computed(() => rustOn(this.part()));
  protected readonly gadgets = computed(() => GADGETS[this.part()]);
}

/** The hole in the belly with its squares, from its upper left corner. */
@Component({
  selector: 'g[appRobotHole]',
  template: `
    <svg:path [attr.d]="rim()" [attr.fill]="edgeColor" />
    <svg:path [attr.d]="hole()" [attr.fill]="holeColor" />
    @for (cell of cells(); track $index) {
      <svg:rect
        [attr.x]="cell[0] + 0.09"
        [attr.y]="cell[1] + 0.09"
        width=".82"
        height=".82"
        rx=".14"
        fill="none"
        [attr.stroke]="lineColor"
        stroke-width=".035"
      />
    }
    @for (one of pictures(); track one.at) {
      <svg:g [attr.transform]="one.at">
        <svg:rect x="-.4" y="-.4" width=".8" height=".8" rx=".14" [attr.fill]="card" />
        <svg:path
          [attr.transform]="one.scale"
          [attr.d]="one.path"
          [attr.fill]="one.color"
          [attr.stroke]="ink"
          stroke-width=".16"
          stroke-linejoin="round"
          paint-order="stroke"
        />
      </svg:g>
    }
    @if (line(); as line) {
      <svg:path
        [attr.d]="line"
        [attr.stroke]="mirror"
        stroke-width=".08"
        stroke-dasharray=".2 .16"
        stroke-linecap="round"
      />
    }
  `,
})
export class RobotHole {
  readonly belly = input.required<Belly>({ alias: 'appRobotHole' });
  protected readonly cells = computed(() => this.belly().cells);
  protected readonly ink = INK;
  protected readonly card = PICTURE;
  protected readonly mirror = MIRROR;
  /** Who goes on which square, as a small picture. */
  protected readonly pictures = computed(() =>
    (this.belly().sockets ?? []).map(({ cell: [x, y], part }) => {
      const cells = poseCells(part, STRAIGHT);
      const { width, height } = extentOf(cells);
      const size = PICTURE_SIZE / Math.max(width, height);
      return {
        at: `translate(${x + 0.5} ${y + 0.5})`,
        scale: `scale(${size}) translate(${-width / 2} ${-height / 2})`,
        path: outlineOf(cells, 0, 0.12),
        color: PART_COLORS[part],
      };
    }),
  );
  protected readonly line = computed(() => {
    const { mirror, width, height } = this.belly();
    return mirror ? `M${width / 2} .1V${height - 0.1}` : null;
  });
  protected readonly edgeColor = HOLE_EDGE;
  protected readonly holeColor = HOLE;
  protected readonly lineColor = HOLE_LINE;
  protected readonly rim = computed(() => outlineOf(this.cells(), -0.07, 0.24));
  protected readonly hole = computed(() => outlineOf(this.cells(), 0, 0.2));
}

/** A robot without its belly: head, arms, feet and a face that sleeps or laughs. */
@Component({
  selector: 'g[appRobotFigure]',
  imports: [Bits],
  template: `
    @let f = figure();
    <svg:g [attr.transform]="at(f.feet)" [appBits]="f.feet.bits" />
    @for (arm of f.arms; track $index) {
      <svg:g [attr.transform]="at(arm)">
        <svg:g class="arm" [class.right]="$index" [appBits]="arm.bits" />
      </svg:g>
    }
    <svg:g [attr.transform]="at(f.head)">
      <svg:g class="head">
        <svg:g [appBits]="f.head.bits" />
        <svg:circle
          [attr.cx]="f.tip.x"
          [attr.cy]="f.tip.y"
          r=".17"
          [attr.fill]="awake() ? lamp : look().dark"
        />
        @for (eye of f.eyes; track $index) {
          @if (awake()) {
            <svg:circle [attr.cx]="eye.x" [attr.cy]="eye.y" [attr.r]="eye.r" fill="#fff" />
            <svg:circle
              [attr.cx]="eye.x"
              [attr.cy]="eye.y"
              [attr.r]="eye.r * 0.52"
              [attr.fill]="ink"
            />
            <svg:circle
              [attr.cx]="eye.x - eye.r * 0.2"
              [attr.cy]="eye.y - eye.r * 0.25"
              [attr.r]="eye.r * 0.2"
              fill="#fff"
            />
          } @else {
            <svg:path
              [attr.d]="lid(eye)"
              fill="none"
              [attr.stroke]="faceColor()"
              stroke-width=".09"
              stroke-linecap="round"
            />
          }
        }
        <svg:path
          [attr.d]="mouth()"
          [attr.fill]="awake() ? '#c23a55' : 'none'"
          [attr.stroke]="faceColor()"
          stroke-width=".08"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg:g>
    </svg:g>
    <svg:g [appBits]="f.body.bits" />
  `,
  styles: `
    :host(.awake) .arm {
      transform: rotate(118deg);
    }
    :host(.awake) .arm.right {
      transform: rotate(-118deg);
    }
    @media (prefers-reduced-motion: no-preference) {
      .arm {
        transition: transform 0.4s cubic-bezier(0.3, 1.6, 0.5, 1);
      }
      :host(.moves.awake) .arm {
        animation: wave 0.7s ease-in-out infinite alternate;
      }
      :host(.moves.awake) .arm.right {
        animation-name: wave-right;
      }
    }
    @keyframes wave {
      from {
        transform: rotate(104deg);
      }
      to {
        transform: rotate(136deg);
      }
    }
    @keyframes wave-right {
      from {
        transform: rotate(-136deg);
      }
      to {
        transform: rotate(-104deg);
      }
    }
    :host-context(.calm-motion) .arm {
      transition: none;
      animation: none;
    }
  `,
  host: { '[class.awake]': 'awake()', '[class.moves]': 'moves()' },
})
export class RobotFigure {
  readonly robot = input.required<number>({ alias: 'appRobotFigure' });
  readonly belly = input.required<{ readonly width: number; readonly height: number }>();
  readonly head = input(1);
  readonly awake = input(false);
  readonly moves = input(false);
  protected readonly ink = INK;
  protected readonly lamp = LAMP;
  protected readonly look = computed(() => robotLook(this.robot()));
  protected readonly figure = computed<Figure>(() =>
    figureOf(this.look(), this.belly().width, this.belly().height, this.head()),
  );
  /** On a screen the face is drawn in light. */
  protected readonly faceColor = computed(() => (this.look().head === 'screen' ? '#bfe9ff' : INK));
  protected readonly mouth = computed(() => {
    const { x, y, w } = this.figure().mouth;
    return this.awake()
      ? `M${x - w / 2} ${y - 0.05}Q${x} ${y + w * 0.75} ${x + w / 2} ${y - 0.05}z`
      : `M${x - w * 0.22} ${y}q${w * 0.22} ${w * 0.16} ${w * 0.44} 0`;
  });
  protected at({ x, y }: { x: number; y: number }) {
    return `translate(${x} ${y})`;
  }
  protected lid({ x, y, r }: { x: number; y: number; r: number }) {
    return `M${x - r} ${y}q${r} ${r * 0.9} ${r * 2} 0`;
  }
}

const HEART: Belly = bellyOf(cellsOf('##/##'));
/** A robot for the album and the finish card, awake and with a dial in its belly. */
@Component({
  selector: 'app-robot-card',
  imports: [RobotFigure, RobotPart],
  template: `
    <svg [attr.viewBox]="box" aria-hidden="true">
      <rect x="-3.100" y="-4.050" width="6.200" height="6.200" rx=".700" [attr.fill]="ground()" />
      <ellipse cx="0" cy="2" rx="1.900" ry=".200" fill="#0002" />
      <g [appRobotFigure]="robot()" [belly]="belly" [awake]="true" />
      <circle cx="0" cy="0" r="1.080" fill="#2b2347" />
      <g [appRobotPart]="part()" transform="scale(.62)" />
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }
  `,
})
export class RobotCard {
  readonly robot = input.required<number>();
  protected readonly box = '-3.1 -4.05 6.2 6.2';
  protected readonly belly = HEART;
  protected readonly ground = computed(() => robotLook(this.robot()).light);
  private readonly parts = ['battery', 'horn', 'bracket', 'spring'] as const;
  protected readonly part = computed<Part>(() => this.parts[this.robot() % this.parts.length]!);
}
