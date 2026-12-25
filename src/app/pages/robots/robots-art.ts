import { Component, computed, input } from '@angular/core';
import { type Bit, type Figure, figureOf, GADGETS } from './robots-figure';
import { HOLE, HOLE_EDGE, HOLE_LINE, INK, LAMP, PART_COLORS, robotLook } from './robots-looks';
import {
  type Cell,
  cellsOf,
  extentOf,
  outlineOf,
  type Part,
  type Pose,
  poseCells,
  STRAIGHT,
} from './robots-parts';
import { type Belly, bellyOf } from './robots-solver';

/** A list of simple shapes, drawn flat. */
@Component({
  selector: 'g[appRobotBits]',
  template: `
    @for (bit of bits(); track $index) {
      @switch (bit.kind) {
        @case ('box') {
          <svg:rect
            [attr.x]="bit.x - bit.w / 2"
            [attr.y]="bit.y - bit.h / 2"
            [attr.width]="bit.w"
            [attr.height]="bit.h"
            [attr.rx]="bit.r"
            [attr.fill]="bit.color"
            [attr.transform]="turned(bit)"
          />
        }
        @case ('ball') {
          <svg:ellipse
            [attr.cx]="bit.x"
            [attr.cy]="bit.y"
            [attr.rx]="bit.w / 2"
            [attr.ry]="bit.h / 2"
            [attr.fill]="bit.color"
            [attr.transform]="turned(bit)"
          />
        }
        @case ('line') {
          <svg:line
            [attr.x1]="bit.x"
            [attr.y1]="bit.y"
            [attr.x2]="bit.w"
            [attr.y2]="bit.h"
            [attr.stroke]="bit.color"
            [attr.stroke-width]="bit.r"
            stroke-linecap="round"
          />
        }
      }
    }
  `,
})
export class RobotBits {
  readonly bits = input.required<readonly Bit[]>({ alias: 'appRobotBits' });
  protected turned({ turn, x, y }: Bit) {
    return turn ? `rotate(${turn} ${x} ${y})` : null;
  }
}

/** One part, turned and flipped, round the middle of its own box. One unit is one square. */
@Component({
  selector: 'g[appRobotPart]',
  imports: [RobotBits],
  template: `
    <svg:g class="flip" [style.transform]="'scaleX(' + (pose().mirror ? -1 : 1) + ')'">
      <svg:g class="turn" [style.transform]="'rotate(' + pose().turn * 90 + 'deg)'">
        <svg:g [attr.transform]="shift()">
          <svg:path [attr.d]="edge()" [attr.fill]="ink" opacity=".55" />
          <svg:path [attr.d]="plate()" [attr.fill]="color()" />
          <svg:path [attr.d]="shine()" fill="none" stroke="#fff" stroke-width=".05" opacity=".5" />
          <svg:g [appRobotBits]="gadgets()" />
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
  protected readonly ink = INK;
  private readonly cells = computed(() => poseCells(this.part(), STRAIGHT));
  protected readonly shift = computed(() => {
    const { width, height } = extentOf(this.cells());
    return `translate(${-width / 2} ${-height / 2})`;
  });
  protected readonly edge = computed(() => outlineOf(this.cells(), 0.015, 0.2));
  protected readonly plate = computed(() => outlineOf(this.cells(), 0.06, 0.18));
  protected readonly shine = computed(() => outlineOf(this.cells(), 0.13, 0.14));
  protected readonly color = computed(() => PART_COLORS[this.part()]);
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
  `,
})
export class RobotHole {
  readonly cells = input.required<readonly Cell[]>({ alias: 'appRobotHole' });
  protected readonly edgeColor = HOLE_EDGE;
  protected readonly holeColor = HOLE;
  protected readonly lineColor = HOLE_LINE;
  protected readonly rim = computed(() => outlineOf(this.cells(), -0.07, 0.24));
  protected readonly hole = computed(() => outlineOf(this.cells(), 0, 0.2));
}

/** A robot without its belly: head, arms, feet and a face that sleeps or laughs. */
@Component({
  selector: 'g[appRobotFigure]',
  imports: [RobotBits],
  template: `
    @let f = figure();
    <svg:g [attr.transform]="at(f.feet)" [appRobotBits]="f.feet.bits" />
    @for (arm of f.arms; track $index) {
      <svg:g [attr.transform]="at(arm)">
        <svg:g class="arm" [class.right]="$index" [appRobotBits]="arm.bits" />
      </svg:g>
    }
    <svg:g [attr.transform]="at(f.head)">
      <svg:g class="head">
        <svg:g [appRobotBits]="f.head.bits" />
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
    <svg:g [appRobotBits]="f.body.bits" />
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
