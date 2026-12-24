import { Component, computed, input, signal } from '@angular/core';
import { count, hourRange, WEEKDAYS } from './usage-format';

/** Light to dark blue: no visits, then four steps up to the busiest hour. */
const STEPS = ['#f1f4f8', '#cce3fd', '#84b9f3', '#338ced', '#1757ac'];

export function heatStep(value: number, max: number): number {
  if (value <= 0 || max <= 0) return 0;
  return Math.min(4, Math.max(1, Math.ceil((value / max) * 4)));
}

/**
 * When visits come: weekdays down, hours across, darker for more. It is a real table, so a
 * screen reader can walk it; pointing at an hour shows its count above.
 */
@Component({
  selector: 'app-heat-grid',
  template: `
    <p class="readout" aria-hidden="true">
      @if (hovered(); as h) {
        <strong>{{ day(h.weekday) }} {{ range(h.hour) }}</strong>
        {{ n(h.value) }} {{ h.value === 1 ? 'visit' : 'visits' }}
      } @else if (best().length) {
        Busiest: <strong>{{ day(best()[0].weekday) }} {{ range(best()[0].hour) }}</strong>
      } @else {
        No visits yet
      }
    </p>
    <div class="wrap" tabindex="0" role="region" aria-label="Visits by weekday and hour">
      <table (pointerleave)="hovered.set(null)">
        <caption class="sr-only">
          Visits by weekday and hour of the day, in the dashboard's time zone
        </caption>
        <thead>
          <tr>
            <td></td>
            @for (hour of hours; track hour) {
              <th scope="col" [class.is-quiet]="hour % 3 !== 0">
                <span>{{ hour }}</span>
              </th>
            }
          </tr>
        </thead>
        <tbody>
          @for (row of heat(); track $index; let weekday = $index) {
            <tr>
              <th scope="row">{{ day(weekday).slice(0, 3) }}</th>
              @for (value of row; track $index; let hour = $index) {
                <td
                  [style.background]="color(value)"
                  (pointerenter)="hovered.set({ weekday, hour, value })"
                >
                  <span class="sr-only">{{ value }}</span>
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
    </div>
    <p class="legend" aria-hidden="true">
      Fewer
      @for (step of steps; track step) {
        <i [style.background]="step"></i>
      }
      More
    </p>
  `,
  styles: `
    :host {
      display: block;
    }
    .readout {
      min-height: 24px;
      margin: 0 0 var(--space-small);
      color: var(--muted);
      font-size: 15px;
    }
    .readout strong {
      color: var(--ink);
    }
    .wrap {
      position: relative;
      overflow-x: auto;
    }
    .wrap:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 2px;
      border-radius: 6px;
    }
    table {
      width: 100%;
      min-width: 420px;
      border-collapse: separate;
      border-spacing: 2px;
      table-layout: fixed;
    }
    thead th {
      height: 18px;
      padding: 0;
      color: var(--muted);
      font-size: 11px;
      font-weight: 400;
      text-align: left;
      overflow: visible;
    }
    thead th.is-quiet span {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    thead td,
    tbody th {
      width: 34px;
    }
    tbody th {
      padding: 0 6px 0 0;
      color: var(--muted);
      font-size: 13px;
      font-weight: 600;
      text-align: left;
    }
    td {
      height: 22px;
      padding: 0;
      border-radius: 3px;
    }
    tbody td:hover {
      outline: 2px solid var(--ink);
      outline-offset: -1px;
    }
    .legend {
      display: flex;
      align-items: center;
      gap: 4px;
      margin: var(--space-small) 0 0;
      color: var(--muted);
      font-size: 13px;
    }
    .legend i {
      width: 18px;
      height: 12px;
      border-radius: 3px;
    }
  `,
})
export class HeatGrid {
  readonly heat = input.required<readonly (readonly number[])[]>();
  protected readonly hours = Array.from({ length: 24 }, (_, hour) => hour);
  protected readonly steps = STEPS;
  protected readonly hovered = signal<{ weekday: number; hour: number; value: number } | null>(
    null,
  );
  private readonly max = computed(() => Math.max(0, ...this.heat().flat()));
  protected readonly best = computed(() =>
    this.heat()
      .flatMap((row, weekday) => row.map((value, hour) => ({ weekday, hour, value })))
      .filter((slot) => slot.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 3),
  );

  protected readonly n = count;
  protected readonly range = hourRange;
  protected readonly day = (weekday: number) => WEEKDAYS[weekday] ?? '';
  protected color(value: number) {
    return STEPS[heatStep(value, this.max())];
  }
}
