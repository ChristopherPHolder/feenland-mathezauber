import { Component, computed, input } from '@angular/core';
import { arrives, type FerryFrame, hullOf, OPEN_DECK } from './ferry-frame';
import { layoutFor, type Mooring, roomiest, rowsOf, ROW } from './ferry-layout';

/** Hulls smaller than this have no room for a number. */
const SMALL = 13;

/**
 * The numbers over the harbour: how many stand on the quay, and how many seats a ferry has. The
 * same over the 3D world and the flat scene.
 */
@Component({
  selector: 'app-ferry-labels',
  template: `
    <span class="sign" [style.left.px]="at().sign.x" [style.top.px]="signTop()">{{ sign() }}</span>
    @if (nights(); as nights) {
      <span class="moons" [style.top.px]="moonTop()">
        @for (moon of moons(nights); track moon) {
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15.500 2.500A9.700 9.700 0 1 0 21.500 15 8 8 0 0 1 15.500 2.500Z" />
          </svg>
        }
      </span>
    }
    @for (dock of docks(); track dock.key) {
      <span
        class="dock"
        [style.left.px]="dock.x"
        [style.top.px]="dock.y"
        [style.width.px]="dock.width"
        [style.height.px]="dock.height"
        >{{ dock.key }}</span
      >
    }
    @for (one of seats(); track one.key) {
      <span
        class="seats"
        [style.left.px]="one.x"
        [style.top.px]="one.y"
        [style.font-size.px]="one.size"
        [style.--hull]="one.hull"
        [class.late]="one.late > 0"
        [style.--late]="one.late + 's'"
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
      font-weight: 800;
      line-height: 1;
      color: var(--ink);
    }
    .sign {
      min-width: 1.15em;
      padding: 0.18em 0.36em;
      border: 3px solid #9a6a3a;
      border-radius: 10px;
      background: #fff3d6;
      box-shadow: 0 3px 0 #6b4a22;
      font-size: clamp(20px, 6.2cqmin, 34px);
      text-align: center;
    }
    .seats {
      min-width: 1.5em;
      padding: 0.16em 0.3em;
      box-sizing: border-box;
      border-radius: 999px;
      background: var(--paper);
      box-shadow: 0 0 0 0.13em var(--hull);
      text-align: center;
    }
    /* One moon for every trip of the night. */
    .moons {
      right: 8px;
      translate: 0 -50%;
      display: flex;
      gap: 4px;
      padding: 6px 12px;
      border-radius: 999px;
      background: #26305ee6;
    }
    .moons svg {
      width: clamp(24px, 9cqmin, 40px);
      fill: #ffe07a;
    }
    /* A landing place that still waits for its ferry. */
    .dock {
      display: grid;
      place-items: center;
      box-sizing: border-box;
      border: 3px dashed #ffffff;
      border-radius: 12px 40% 40% 12px;
      background: #1d5f8a47;
      color: #ffffff;
      font-size: clamp(15px, 5cqmin, 26px);
      text-shadow: 0 1px 3px #123a57;
    }
    @media (prefers-reduced-motion: no-preference) {
      .seats.late {
        animation: seats-in 0.3s ease-out var(--late) both;
      }
    }
    @keyframes seats-in {
      from {
        opacity: 0;
      }
    }
    :host-context(.calm-motion) .seats.late {
      animation: none;
    }
  `,
})
export class FerryLabels {
  readonly frame = input.required<FerryFrame>();
  readonly sign = input.required<string>();
  /** The time track lies across the top: the sign stands below it. */
  readonly timed = input(false);
  protected readonly signTop = computed(() => {
    const { sign, height } = this.at();
    return this.timed() ? Math.max(sign.y, height < 320 ? 56 : 72) : sign.y;
  });
  /** How many trips the night has; the ferries need the room once they are out. */
  protected readonly nights = computed(() => {
    const { harbour, convoy } = this.frame();
    return convoy.length ? 0 : (harbour.nights ?? 0);
  });
  /** The moons hang over the open water. */
  protected readonly moonTop = computed(() => {
    const { shore, height } = this.at();
    return Math.max(shore, this.timed() ? (height < 320 ? 50 : 72) : 0) + 26;
  });
  readonly width = input(0);
  readonly height = input(0);

  protected readonly at = computed(() =>
    layoutFor(this.width(), this.height(), this.frame().harbour),
  );

  protected moons(nights: number): readonly number[] {
    return Array.from({ length: nights }, (_, n) => n);
  }
  /** The landing places without a ferry. */
  protected readonly docks = computed(() => {
    const { convoy, harbour } = this.frame();
    if (!harbour.docks) return [];
    const { width, height } = roomiest(harbour.decks);
    return this.at()
      .lanes.map(({ x, y, q }, n) => ({
        key: n + 1,
        x,
        y: y + q * 0.12,
        width: width * q * 0.9,
        height: height * q * 0.84,
      }))
      .slice(convoy.length);
  });

  protected readonly seats = computed(() => {
    const { convoy, moored, harbour } = this.frame();
    const at = this.at();
    const label = (key: string, spot: Mooring, seats: number, late: number) => ({
      key,
      text: seats ? `${seats}` : '?',
      hull: hullOf(seats).hull,
      x: spot.x,
      // On the side of the hull, under the front row of seats.
      y: spot.y + ((rowsOf(seats || OPEN_DECK) / 2) * ROW + 0.42) * spot.q,
      size: Math.max(12, Math.min(20, spot.q * 0.62)),
      late,
    });
    const berths = moored
      ? harbour.berths.map((seats, n) => label(`berth${n}`, at.berths[n]!, seats, 0))
      : [];
    const out = convoy.flatMap(({ seats }, n) =>
      at.lanes[n]!.q >= SMALL
        ? [label(`lane${n}`, at.lanes[n]!, seats, arrives(seats, n, harbour.busy))]
        : [],
    );
    return [...berths, ...out];
  });
}
