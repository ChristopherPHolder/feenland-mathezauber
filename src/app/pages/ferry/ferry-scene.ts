import { Component, computed, input } from '@angular/core';
import { boardSeconds, hopAt, hullOf, seatsOf, whereIs, type FerryFrame } from './ferry-frame';
import {
  colsOf,
  ferrySize,
  layoutFor,
  placeAt,
  rowsOf,
  ROW,
  seatAt,
  type Mooring,
} from './ferry-layout';
import { FerryPenguin, LATE_SCARF, scarfOf } from './ferry-penguin';

interface Boat extends Mooring {
  readonly key: string;
  readonly hull: string;
  readonly paint: string;
  readonly deck: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  readonly seats: readonly { readonly x: number; readonly y: number }[];
  /** Where a fish crate stands instead of a penguin. */
  readonly crates: readonly { readonly x: number; readonly y: number }[];
  readonly shy: boolean;
  readonly delay: number;
}

/** The outline of a ferry's hull round its deck, in seats: the bow points right. */
function hullPath(cols: number, rows: number): string {
  const left = -cols / 2 - 0.55;
  const right = cols / 2 + 0.25;
  const top = (-rows / 2) * ROW - 0.2;
  const low = (rows / 2) * ROW + 0.2;
  return (
    `M${left} ${top}H${right}Q${right + 0.95} ${top + 0.1} ${right + 0.9} ${(top + low) / 2}` +
    `V${low - 0.1}Q${right + 0.5} ${low + 0.5} ${right} ${low + 0.55}H${left + 0.25}Q${left} ${low + 0.5} ${left} ${low}Z`
  );
}

/**
 * The harbour as a drawing: for devices without WebGL, and for the film. It shows the same frame
 * in the same places as the 3D world.
 */
@Component({
  selector: 'app-ferry-scene',
  imports: [FerryPenguin],
  template: `<svg
    [attr.viewBox]="'0 0 ' + at().width + ' ' + at().height"
    [class.night]="frame().night"
    aria-hidden="true"
  >
    <rect class="sky" width="100%" [attr.height]="at().shore" />
    <rect class="sand" width="100%" height="100%" [attr.y]="at().shore * 0.72" />
    <rect
      class="sea"
      width="100%"
      height="100%"
      [attr.y]="at().shore * 0.72"
      [attr.opacity]="frame().tide === null ? 1 : 0.15 + 0.85 * frame().tide!"
    />
    @for (hill of hills(); track $index) {
      <path class="far" [attr.d]="hill" />
    }
    @for (fir of firs(); track $index) {
      <g [attr.transform]="fir">
        <path class="fir" d="M0 -26L9 -12H5L12 2H-12L-5 -12H-9Z" />
        <path class="fir-snow" d="M0 -26L5 -18H-5ZM-5 -12H5L8 -6H-8Z" />
      </g>
    }
    @for (floe of floes(); track $index) {
      <g [attr.transform]="floe">
        <path class="floe-side" d="M-15 1L-8 -7L6 -8L15 -1L10 9L-6 10Z" />
        <path class="floe" d="M-13 -1L-7 -7L6 -8L13 -2L9 5L-5 6Z" />
      </g>
    }
    @for (home of homes(); track $index) {
      <g [attr.transform]="home">
        <path class="igloo" d="M-14 0A14 12 0 0 1 14 0Z" />
        <path class="door" d="M-4 0A4 6 0 0 1 4 0Z" />
      </g>
    }
    <path class="ice-side" [attr.d]="ice().side" />
    <path class="ice" [attr.d]="ice().top" />
    @for (step of prints(); track $index) {
      <ellipse class="print" rx="3" ry="2" [attr.cx]="step.x" [attr.cy]="step.y" />
    }
    <path class="jetty" [attr.d]="jetty().boards" [attr.stroke-width]="jetty().deep" />
    <path
      class="gaps"
      [attr.d]="jetty().boards"
      [attr.stroke-width]="jetty().deep"
      [attr.stroke-dasharray]="'2 ' + jetty().board"
    />
    @for (boat of boats(); track boat.key) {
      <g
        class="boat"
        [class.shy]="boat.shy"
        [style.transform]="
          'translate(' + boat.x + 'px,' + boat.y + 'px) scale(' + boat.q + ')' + lean($index)
        "
        [style.transition-delay]="boat.delay + 's'"
      >
        <path class="wake" [attr.d]="boat.hull" transform="translate(-0.12 0.2)" />
        <path class="hull" [attr.d]="boat.hull" [attr.fill]="boat.paint" />
        <rect
          class="deck"
          rx="0.24"
          [attr.x]="boat.deck.x"
          [attr.y]="boat.deck.y"
          [attr.width]="boat.deck.w"
          [attr.height]="boat.deck.h"
        />
        @for (seat of boat.seats; track $index) {
          <ellipse class="seat" rx="0.36" ry="0.26" [attr.cx]="seat.x" [attr.cy]="seat.y" />
        }
        @for (crate of boat.crates; track $index) {
          <g [attr.transform]="'translate(' + crate.x + ' ' + crate.y + ')'">
            <rect class="crate" x="-0.36" y="-0.42" width="0.72" height="0.66" rx="0.06" />
            <path class="slats" d="M-0.36 -0.2H0.36M-0.36 0.03H0.36" />
            <path
              class="fish"
              d="M-0.24 -0.44Q0 -0.68 0.2 -0.46L0.34 -0.6V-0.3L0.2 -0.42Q0 -0.24 -0.24 -0.44Z"
            />
          </g>
        }
      </g>
    }
    @for (one of penguins(); track one.i) {
      <g
        class="penguin"
        [class.sad]="frame().mood === 'oops'"
        [class.new]="one.late"
        [style.transform]="'translate(' + one.x + 'px,' + one.y + 'px) scale(' + one.size + ')'"
        [style.transition-delay]="one.delay + 's'"
        [style.animation-delay]="one.delay + 's'"
      >
        <g appFerryPenguin [who]="one.who" [scarf]="one.scarf" />
      </g>
    }
  </svg>`,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .sky {
      fill: #d8f0fb;
    }
    .sand {
      fill: #efd59b;
    }
    .sea {
      fill: #5fb8dd;
      transition: opacity 0.3s linear;
    }
    .far {
      fill: #f4fbff;
    }
    .igloo {
      fill: #ffffff;
      stroke: #a9cfe3;
      stroke-width: 1.5;
    }
    .door {
      fill: #6d8fae;
    }
    .ice {
      fill: #f2faff;
    }
    .floe {
      fill: #ffffff;
    }
    .floe-side {
      fill: #a9dcf0;
    }
    .fir {
      fill: #3f8a78;
    }
    .fir-snow {
      fill: #f3fafe;
    }
    .print {
      fill: #c6dcee;
    }
    .jetty {
      fill: none;
      stroke: #c79060;
    }
    .gaps {
      fill: none;
      stroke: #93613a;
    }
    .ice-side {
      fill: #a5d6ec;
    }
    .night .sky {
      fill: #6c74b5;
    }
    .night .sea {
      fill: #3c72ab;
    }
    .night .door {
      fill: #ffd23f;
    }
    .night .ice {
      fill: #dfe8fb;
    }
    .wake {
      fill: #ffffff66;
    }
    .hull {
      stroke: #26304d66;
      stroke-width: 0.06;
    }
    .deck {
      fill: #ffe9c7;
    }
    .seat {
      fill: #d9a86c;
    }
    .crate {
      fill: #b9824c;
      stroke: #6f4a26;
      stroke-width: 0.06;
    }
    .slats {
      stroke: #6f4a26;
      stroke-width: 0.05;
    }
    .fish {
      fill: #f28a5b;
      stroke: #a34a2a;
      stroke-width: 0.04;
    }
    .boat.shy {
      opacity: 0.55;
    }
    @media (prefers-reduced-motion: no-preference) {
      .penguin {
        transition: transform 0.5s cubic-bezier(0.3, 0, 0.4, 1);
      }
      .boat {
        transition: transform 0.6s ease-in-out;
      }
      .penguin.new {
        animation: come 0.4s ease-out both;
      }
    }
    @keyframes come {
      from {
        opacity: 0;
      }
    }
    :host-context(.calm-motion) .penguin,
    :host-context(.calm-motion) .boat {
      transition: none;
      animation: none;
    }
  `,
})
export class FerryScene {
  readonly frame = input.required<FerryFrame>();
  /** The box in pixels; 0 lays it out at a default size. */
  readonly width = input(0);
  readonly height = input(0);

  protected readonly at = computed(() =>
    layoutFor(this.width(), this.height(), this.frame().harbour),
  );

  /** With the water gone the ferries lie crooked on the sand. */
  protected lean(n: number): string {
    return this.frame().tide === 0 ? ` rotate(${n % 2 ? -7 : 7}deg)` : '';
  }

  protected readonly hills = computed(() => {
    const { width, shore } = this.at();
    const base = shore * 0.98;
    return [0, 0.3, 0.62, 0.86].map((from, n) => {
      const left = width * (from - 0.06);
      const span = width * (n % 2 ? 0.34 : 0.42);
      const high = shore * (n % 2 ? 0.5 : 0.66);
      return `M${left} ${base}Q${left + span / 2} ${base - 2 * high} ${left + span} ${base}Z`;
    });
  });
  protected readonly homes = computed(() => {
    const { width, shore } = this.at();
    const size = shore / 44;
    return [0.14, 0.34, 0.55, 0.72, 0.9].map(
      (x, n) => `translate(${width * x} ${shore * (n % 2 ? 0.94 : 0.86)}) scale(${size})`,
    );
  });

  /** Firs between the igloos. */
  protected readonly firs = computed(() => {
    const { width, shore } = this.at();
    const size = shore / 52;
    return [0.05, 0.24, 0.29, 0.45, 0.64, 0.81, 0.97].map(
      (x, n) =>
        `translate(${width * x} ${shore * (n % 3 ? 0.9 : 0.74)}) scale(${size * (n % 2 ? 1 : 0.8)})`,
    );
  });
  /** Floes where no ferry goes: between the lanes there is no room, so they lie at the edges. */
  protected readonly floes = computed(() => {
    const at = this.at();
    const { width, height, quay, wide, shore, lanes, berths } = at;
    const { harbour } = this.frame();
    const x0 = wide ? quay.width : 0;
    const low = wide ? height : quay.y;
    const size = Math.min(width, height) / 330;
    const spots: string[] = [];
    for (let n = 0; n < 14 && spots.length < 6; n++) {
      const x = x0 + (width - x0) * (0.08 + ((n * 0.37) % 0.88));
      const y = shore + (low - shore) * (0.12 + ((n * 0.29) % 0.78));
      const boats = [
        ...lanes.map((lane) => ({ ...lane, seats: Math.max(...harbour.decks) })),
        ...berths.map((berth, k) => ({ ...berth, seats: harbour.berths[k]! })),
      ];
      const clear = boats.every(({ x: bx, y: by, q, seats }) => {
        const boat = ferrySize(seats);
        return (
          Math.abs(bx - x) > (boat.width * q) / 2 + 17 * size ||
          Math.abs(by - y) > (boat.height * q) / 2 + 14 * size
        );
      });
      if (clear) spots.push(`translate(${x} ${y}) scale(${size * (0.8 + (n % 3) * 0.25)})`);
    }
    return spots;
  });
  /** Footprints on the way to the ferries. */
  protected readonly prints = computed(() => {
    const { quay, height, wide } = this.at();
    const step = Math.max(9, height * 0.03);
    return Array.from({ length: 12 }, (_, n) => ({
      x: quay.x + quay.width * (wide ? 0.12 : 0.2) + n * step * 0.9,
      y: quay.y + quay.height * 0.97 - n * step * 0.55 + (n % 2) * 5,
    }));
  });
  /** The boards along the edge: one thick line, and the gaps between them as its dashes. */
  protected readonly jetty = computed(() => {
    const { quay, wide, width, height } = this.at();
    const deep = Math.min(width, height) * (wide ? 0.075 : 0.05);
    const boards = wide
      ? `M${quay.width - deep / 2} ${quay.y - 6}V${height + 9}`
      : `M0 ${quay.y + deep / 2}H${width}`;
    return { deep, boards, board: Math.max(6, deep * 0.35) };
  });

  /** The quay with its edge of blue ice, a little wavy. */
  protected readonly ice = computed(() => {
    const { quay, wide, width, height } = this.at();
    const deep = Math.max(6, height * 0.022);
    const edge = (off: number) => {
      if (!wide) {
        const y = quay.y + off;
        let d = `M0 ${y}`;
        for (let n = 0; n < 6; n++) d += `q${width / 12} ${n % 2 ? 4 : -4} ${width / 6} 0`;
        return `${d}V${height + 9}H0Z`;
      }
      const x = quay.width + off * 0.6;
      let d = `M${x} ${quay.y - 6}`;
      const step = (height - quay.y + 12) / 5;
      for (let n = 0; n < 5; n++) d += `q${n % 2 ? 5 : -5} ${step / 2} 0 ${step}`;
      return `${d}H0V${quay.y - 6}Z`;
    };
    return { top: edge(0), side: edge(deep) };
  });

  protected readonly boats = computed<readonly Boat[]>(() => {
    const { convoy, harbour, moored, called } = this.frame();
    const at = this.at();
    const boat = (key: string, spot: Mooring, seats: number, open: boolean, shy = false): Boat => {
      const cols = colsOf(seats);
      const rows = rowsOf(seats);
      const places = open ? [] : Array.from({ length: seats }, (_, seat) => seatAt(seats, seat));
      const free = seats - (harbour.cargo ?? 0);
      return {
        ...spot,
        key,
        hull: hullPath(cols, rows),
        paint: hullOf(open ? 0 : seats).hull,
        deck: {
          x: -cols / 2 - 0.2,
          y: (-rows / 2) * ROW - 0.05,
          w: cols + 0.4,
          h: rows * ROW + 0.1,
        },
        seats: places.slice(0, free),
        crates: places.slice(free),
        shy,
        delay: 0,
      };
    };
    const lying = moored
      ? harbour.berths.map((seats, n) =>
          boat(`berth${n}`, at.berths[n]!, seats, false, called !== null && called !== n),
        )
      : [];
    const out = convoy.map((ferry, n) =>
      boat(`lane${n}`, at.lanes[n]!, seatsOf(ferry), ferry.seats === 0),
    );
    return [...out, ...lying];
  });

  protected readonly penguins = computed(() => {
    const frame = this.frame();
    const at = this.at();
    const hurry = boardSeconds(frame) > 1.2;
    return Array.from({ length: frame.n }, (_, i) => {
      const spot = whereIs(frame, i);
      const look = {
        i,
        who: i === 0 ? frame.passenger : null,
        late: i >= frame.n - frame.late,
        scarf: i >= frame.n - frame.late ? LATE_SCARF : scarfOf(i),
      };
      if ('place' in spot) {
        const { x, y } = placeAt(at, spot.place);
        return { ...look, x, y, size: (at.p * 1.05) / 100, delay: 0 };
      }
      const lane = at.lanes[spot.ferry]!;
      const ferry = frame.convoy[spot.ferry]!;
      const seat = seatAt(ferry.seats || spot.of, spot.seat);
      return {
        ...look,
        x: lane.x + seat.x * lane.q,
        y: lane.y + (seat.y + 0.12) * lane.q,
        size: (lane.q * 1.05) / 100,
        delay: hurry ? hopAt(frame, i) : 0,
      };
    });
  });
}
