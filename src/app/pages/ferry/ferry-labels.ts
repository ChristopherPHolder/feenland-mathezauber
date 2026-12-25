import { Component, computed, input } from '@angular/core';
import { arrives, type FerryFrame, hullOf, OPEN_DECK } from './ferry-frame';
import { layoutFor, type Mooring, rowsOf, ROW } from './ferry-layout';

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
  readonly width = input(0);
  readonly height = input(0);

  protected readonly at = computed(() =>
    layoutFor(this.width(), this.height(), this.frame().harbour),
  );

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
