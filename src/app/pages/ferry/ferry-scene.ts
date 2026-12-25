import { Component, computed, input } from '@angular/core';
import { boardSeconds, hopAt, hullOf, seatsOf, whereIs, type FerryFrame } from './ferry-frame';
import { colsOf, layoutFor, placeAt, rowsOf, ROW, seatAt, type Mooring } from './ferry-layout';
import { FerryPenguin, scarfOf } from './ferry-penguin';

interface Boat extends Mooring {
  readonly key: string;
  readonly hull: string;
  readonly paint: string;
  readonly deck: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  readonly seats: readonly { readonly x: number; readonly y: number }[];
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
    @for (home of homes(); track $index) {
      <g [attr.transform]="home">
        <path class="igloo" d="M-14 0A14 12 0 0 1 14 0Z" />
        <path class="door" d="M-4 0A4 6 0 0 1 4 0Z" />
      </g>
    }
    <path class="ice-side" [attr.d]="ice().side" />
    <path class="ice" [attr.d]="ice().top" />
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
      </g>
    }
    @for (one of penguins(); track one.i) {
      <g
        class="penguin"
        [class.sad]="frame().mood === 'oops'"
        [style.transform]="'translate(' + one.x + 'px,' + one.y + 'px) scale(' + one.size + ')'"
        [style.transition-delay]="one.delay + 's'"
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
    }
    :host-context(.calm-motion) .penguin,
    :host-context(.calm-motion) .boat {
      transition: none;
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
        seats: open ? [] : Array.from({ length: seats }, (_, seat) => seatAt(seats, seat)),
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
        scarf: scarfOf(i),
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
