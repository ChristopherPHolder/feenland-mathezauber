import { Component, computed, input, output } from '@angular/core';
import { HopLine, lineOffset, PlacedHop } from './clock-hops';

interface Point {
  readonly time: number;
  /** Left edge to right edge, 0 … 100. */
  readonly x: number;
}

/** The share of the line a hop needs at least, so a five-minute hop still has room for its bubble. */
const MIN_SHARE = 0.17;
const LEFT = 7;
const WIDTH = 86;

/**
 * The "how long?" time line the child builds: the start (or now, when counting back), a stop
 * for every full hour on the way and the far end. Tapping a stop places a hop there; each hop
 * gets a bubble with the minutes the child typed for it, or "?" while they type. Hop sizes are
 * never shown before the child has typed them.
 */
@Component({
  selector: 'app-clock-hop-line',
  template: `<div class="line" role="group" [attr.aria-label]="label()">
    <svg class="arcs" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
      <line class="rail" [attr.x1]="LEFT" y1="38" [attr.x2]="LEFT + WIDTH" y2="38" />
      @for (arc of arcs(); track $index) {
        <path class="arc" [class.active]="arc.active" [attr.d]="arc.path" />
      }
    </svg>
    @for (arc of arcs(); track $index) {
      <svg
        class="tip"
        viewBox="0 0 14 14"
        [style.left.%]="arc.end"
        [style.rotate.deg]="arc.lean"
        aria-hidden="true"
      >
        <path d="M0 1 14 7 0 13z" />
      </svg>
    }
    @for (arc of arcs(); track $index) {
      <span
        class="bubble"
        [class.active]="arc.active"
        [class.done]="arc.size !== null"
        [style.left.%]="arc.mid"
        aria-hidden="true"
        >{{ arc.size ?? (arc.active ? typed() || '?' : '?') }}</span
      >
    }
    @for (point of points(); track point.time) {
      @let isFrom = point.time === line().from;
      @let isOpen = open().includes(point.time);
      @if (isFrom) {
        <span class="stop from" [style.left.%]="point.x">
          <span class="dot" aria-hidden="true"></span>
          <span class="time">{{ text()(point.time) }}</span>
        </span>
      } @else {
        <button
          type="button"
          class="stop target"
          [class.far]="point.time === far()"
          [class.placed]="placed().includes(point.time)"
          [class.is-guided]="guided() && isOpen"
          [style.left.%]="point.x"
          [disabled]="disabled() || !isOpen"
          [attr.aria-label]="hopTo()(point.time)"
          (click)="tap.emit(point.time)"
        >
          <span class="dot" aria-hidden="true"></span>
          <span class="time">{{ text()(point.time) }}</span>
        </button>
      }
    }
  </div>`,
  styles: `
    :host {
      display: block;
    }
    .line {
      position: relative;
      height: 96px;
    }
    .arcs {
      position: absolute;
      inset: 6px 0 auto;
      width: 100%;
      height: 48px;
      overflow: visible;
    }
    .rail {
      stroke: #9bb3cc;
      stroke-width: 3;
      stroke-linecap: round;
      vector-effect: non-scaling-stroke;
    }
    .arc {
      fill: none;
      stroke: var(--sky-deep);
      stroke-width: 2.5;
      vector-effect: non-scaling-stroke;
    }
    .arc.active {
      stroke-dasharray: 5 4;
    }
    /* Which way the hop goes: on to the right, or back to the left. */
    .tip {
      position: absolute;
      top: 42px;
      width: 14px;
      height: 14px;
      margin: -7px 0 0 -14px;
      transform-origin: 100% 50%;
      fill: var(--sky-deep);
      pointer-events: none;
    }
    @media (prefers-reduced-motion: no-preference) {
      .arc.active {
        animation: hop-flow 0.6s linear infinite;
      }
    }
    @keyframes hop-flow {
      from {
        stroke-dashoffset: 9;
      }
    }
    :host-context(.calm-motion) .arc.active {
      animation: none;
    }
    .bubble {
      position: absolute;
      top: 0;
      min-width: 30px;
      height: 26px;
      padding: 0 6px;
      transform: translateX(-50%);
      border: 2px solid var(--sky-deep);
      border-radius: 13px;
      background: var(--paper);
      color: var(--sky-deep);
      font: 600 16px/22px var(--font-sans);
      text-align: center;
    }
    .bubble.active {
      border-color: var(--ink);
      box-shadow: 0 0 0 3px #ffd84a;
      color: var(--ink);
    }
    .bubble.done {
      background: var(--sky-deep);
      color: #fff;
    }
    .stop {
      position: absolute;
      top: 44px;
      display: grid;
      justify-items: center;
      gap: 2px;
      min-width: 48px;
      min-height: 48px;
      padding: 0 4px;
      transform: translateX(-50%);
      border: 0;
      background: none;
      color: var(--ink);
      font: 600 14px var(--font-sans);
    }
    .dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: var(--sky-deep);
    }
    .target {
      cursor: pointer;
      border-radius: 12px;
    }
    .target:not(:disabled) .dot {
      width: 18px;
      height: 18px;
      margin-top: -3px;
      border: 3px solid var(--sky-deep);
      background: var(--paper);
    }
    .target:not(:disabled) .time {
      padding: 0 6px;
      border-radius: 8px;
      background: #dbe9f7;
    }
    .target.far .dot,
    .target.far:not(:disabled) .dot {
      border-color: var(--pink);
    }
    .target.far.placed .dot,
    .target.far:disabled .dot {
      background: var(--pink);
    }
    .target:disabled {
      cursor: default;
      color: var(--ink);
    }
    .target:focus-visible {
      outline: 3px solid var(--sky-deep);
      outline-offset: 2px;
    }
    .target.is-guided {
      animation: hop-halo 1.1s ease-in-out infinite alternate;
    }
    @keyframes hop-halo {
      from {
        box-shadow: 0 0 0 0 #ffd84a00;
      }
      to {
        box-shadow: 0 0 0 5px #ffd84acc;
      }
    }
    :host-context(.calm-motion) .target.is-guided {
      animation: none;
      box-shadow: 0 0 0 4px #ffd84acc;
    }
  `,
})
export class ClockHopLine {
  readonly line = input.required<HopLine>();
  readonly hops = input.required<readonly PlacedHop[]>();
  /** The stops the child may tap now. */
  readonly open = input.required<readonly number[]>();
  /** What the pad holds for the hop being sized. */
  readonly typed = input('');
  readonly disabled = input(false);
  readonly guided = input(false);
  readonly label = input.required<string>();
  /** Writes a time the way this turn shows times. */
  readonly text = input.required<(time: number) => string>();
  /** The name of the button for a stop: "Hop to 4:00". */
  readonly hopTo = input.required<(time: number) => string>();
  readonly tap = output<number>();

  protected readonly LEFT = LEFT;
  protected readonly WIDTH = WIDTH;

  protected readonly far = computed(() => this.line().stops.at(-1)!);
  protected readonly placed = computed(() => this.hops().map((hop) => hop.to));

  /** The stops in time order, spaced to scale but with room for short hops. */
  protected readonly points = computed<Point[]>(() => {
    const line = this.line();
    const ordered = [...line.stops].sort((a, b) => lineOffset(line, a) - lineOffset(line, b));
    const total = Math.max(1, lineOffset(line, ordered.at(-1)!));
    const shares = ordered
      .slice(1)
      .map((time, index) =>
        Math.max(MIN_SHARE, (lineOffset(line, time) - lineOffset(line, ordered[index])) / total),
      );
    const sum = shares.reduce((a, b) => a + b, 0);
    let x = LEFT;
    const points: Point[] = [{ time: ordered[0], x }];
    shares.forEach((share, index) => {
      x += (share / sum) * WIDTH;
      points.push({ time: ordered[index + 1], x });
    });
    return points;
  });

  protected readonly arcs = computed(() => {
    const where = new Map(this.points().map((point) => [point.time, point.x]));
    let from = this.line().from;
    return this.hops().map((hop, index) => {
      const a = where.get(from) ?? LEFT;
      const b = where.get(hop.to) ?? LEFT;
      from = hop.to;
      const mid = (a + b) / 2;
      const active = hop.size === null && index === this.hops().length - 1;
      // The arrow leans the way the arc comes down, on a line about 340 pixels wide.
      const lean = (Math.atan2(41, (b - mid) * 3.4) * 180) / Math.PI;
      return { path: `M${a} 36 Q${mid} 2 ${b} 36`, mid, end: b, lean, size: hop.size, active };
    });
  });
}
