import { Component, computed, input } from '@angular/core';
import type { DiveFrame } from './dive-frame';
import { boatPlace, depthY, layoutFor, swimmerPlace, wayPlace } from './dive-layout';

/** A number on the rope makes room for a station that hangs so close to it, in pixels. */
const CLOSE_LABELS = 28;

/**
 * The numbers over the scene: on the rope, on the boat, on the stations and on the animals. The
 * same over the 3D world and the flat scene.
 */
@Component({
  selector: 'app-dive-labels',
  template: `
    @for (mark of marks(); track mark.at) {
      <span
        class="mark"
        [class.beside]="mark.lit !== null"
        [class.lit]="mark.lit"
        [class.wanted]="mark.wanted"
        [style.left.px]="at().rope.x - at().unit * 0.5"
        [style.top.px]="mark.y"
        >{{ mark.text }}</span
      >
    }
    @if (frame().goal; as goal) {
      <span class="goal" [style.left.px]="at().goal.x" [style.top.px]="at().goal.y">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3v15M6 12l6 7 6-7" />
        </svg>
        {{ goal }}
      </span>
    }
    @if (way(); as way) {
      <span class="way" [style.left.px]="way.x" [style.top.px]="way.y">{{ way.text }}</span>
    }
    @if (tag(); as tag) {
      <span class="tag" [style.left.px]="tag.x" [style.top.px]="tag.y">{{ tag.text }}</span>
    }
    @for (one of swimmers(); track one.key) {
      <span
        class="name"
        [class.home]="one.home && !one.other"
        [style.left.px]="one.x"
        [style.top.px]="one.y"
        >{{ one.text }}</span
      >
    }
  `,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      pointer-events: none;
      font-family: var(--font-sans);
      font-variant-numeric: tabular-nums;
    }
    span {
      position: absolute;
      translate: -50% -50%;
      color: var(--ink);
      font-weight: 800;
      line-height: 1;
      white-space: nowrap;
    }
    .mark {
      translate: -100% -50%;
      padding: 0.16em 0.42em 0.2em;
      border-radius: 8px;
      background: var(--paper);
      box-shadow: 0 0 0 2px #14436e;
      font-size: clamp(16px, 4.6cqmin, 24px);
    }
    .mark.wanted {
      background: #ffd9e6;
      box-shadow: 0 0 0 3px var(--pink);
    }
    .way {
      translate: 0 -50%;
      padding: 0.16em 0.42em 0.2em;
      border-radius: 0.5em;
      background: var(--paper);
      box-shadow: 0 0 0 3px var(--pink);
      font-size: clamp(16px, 5cqmin, 27px);
    }
    .mark.lit {
      background: #ffe27a;
    }
    .goal {
      display: flex;
      align-items: center;
      gap: 0.2em;
      padding: 0.2em 0.5em 0.24em 0.34em;
      border: 3px solid #8a5a34;
      border-radius: 10px;
      background: #fff3d6;
      box-shadow: 0 3px 0 #5d3a1f;
      font-size: clamp(19px, 6cqmin, 34px);
    }
    .goal svg {
      width: 0.9em;
      height: 0.9em;
      fill: none;
      stroke: var(--pink);
      stroke-width: 4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .tag,
    .name {
      padding: 0.18em 0.45em 0.22em;
      border-radius: 0.5em;
      background: #ffe39a;
      box-shadow: 0 0 0 2px #a5670a;
      font-size: clamp(15px, 4.4cqmin, 25px);
    }
    .name {
      background: var(--paper);
      box-shadow: 0 0 0 2px #14436e;
      font-size: clamp(14px, 4cqmin, 22px);
    }
    .name.home {
      background: #d9f7d2;
      box-shadow: 0 0 0 2px #2c7a3f;
    }
    @media (prefers-reduced-motion: no-preference) {
      .mark,
      .goal {
        animation: appear 0.35s 0.45s ease-out both;
      }
      .name.home {
        animation: settle 0.45s cubic-bezier(0.3, 1.6, 0.5, 1);
      }
    }
    @keyframes appear {
      from {
        opacity: 0;
      }
    }
    @keyframes settle {
      from {
        scale: 1.5;
      }
    }
    :host-context(.calm-motion) span {
      animation: none;
    }
  `,
})
export class DiveLabels {
  readonly frame = input.required<DiveFrame>();
  /** The time track lies across the top. */
  readonly timed = input(false);
  readonly width = input(0);
  readonly height = input(0);

  protected readonly at = computed(() => layoutFor(this.width(), this.height(), this.timed()));

  /** The numbers on the rope; a station takes the place of the number beside it. */
  protected readonly marks = computed(() => {
    const at = this.at();
    const { marks, stations, rope } = this.frame();
    const y = (depth: number) => depthY(at, rope, depth);
    return [
      ...marks
        .filter(
          ({ at: depth, text }) =>
            text !== null && !stations.some((one) => Math.abs(y(one.at) - y(depth)) < CLOSE_LABELS),
        )
        .map(({ at: depth, text }) => ({
          at: depth,
          text,
          y: y(depth),
          lit: null,
          wanted: false,
        })),
      ...stations.map(({ at: depth, text, lit, wanted }) => ({
        at: depth,
        text,
        y: y(depth),
        lit,
        wanted,
      })),
    ];
  });

  /** Under the boat, or over it where the rope ends. */
  protected readonly tag = computed(() => {
    const frame = this.frame();
    if (!frame.tag) return null;
    const at = this.at();
    const boat = boatPlace(at, frame);
    const { way } = frame;
    // On the other side of the boat than the way to go.
    const down = way ? Math.sign(way.from - way.to) : boat.y > at.height - at.unit * 2.4 ? -1 : 1;
    return { text: frame.tag, x: boat.x + at.unit * 0.1, y: boat.y + down * at.unit * 1.25 };
  });

  protected readonly way = computed(() => {
    const { way, rope } = this.frame();
    return way && { text: way.text, ...wayPlace(this.at(), rope, way).text };
  });

  protected readonly swimmers = computed(() => {
    const at = this.at();
    const { swimmers, rope } = this.frame();
    return swimmers.map((one, n) => {
      const place = swimmerPlace(at, rope, swimmers, n);
      return {
        key: `${n}${one.home}`,
        text: one.text,
        home: one.home,
        other: one.other,
        x: place.x,
        y: place.y + at.unit * (one.home ? 0.7 : 0.95),
      };
    });
  });
}
