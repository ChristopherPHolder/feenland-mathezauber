import { Component, inject, input } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { FarmBeast, FarmGood } from './farm-art';
import { farmText, type FarmMessageKey } from './farm-messages';
import type { Beast, Good } from './farm-rules';

/** The next mornings with or without one more animal. */
export interface ForecastRow {
  readonly beast: Beast | null;
  readonly label: string;
  readonly counts: readonly number[];
}
export interface Outlook {
  readonly good: Good;
  /** The truck takes so many. */
  readonly need: number;
  readonly rows: readonly ForecastRow[];
}

/** The lamp: how much there will be on the next mornings. Comparing is up to the child. */
@Component({
  selector: 'app-farm-forecast',
  imports: [FarmBeast, FarmGood],
  template: `<table>
    <caption class="sr-only">
      {{
        t('forecast')
      }}
    </caption>
    <thead>
      <tr>
        <th scope="col">
          <app-farm-good [kind]="outlook().good" /><span class="sr-only">{{ t('forecast') }}</span>
        </th>
        @for (_ of outlook().rows[0]!.counts; track $index) {
          <th scope="col" class="moon">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 3a9 9 0 1 0 6 13A8 8 0 0 1 15 3z" /></svg
            >{{ $index + 1 }}
          </th>
        }
      </tr>
    </thead>
    <tbody>
      @for (row of outlook().rows; track $index) {
        <tr>
          <th scope="row">
            @if (row.beast; as beast) {
              <span class="more" aria-hidden="true">+</span><app-farm-beast [kind]="beast" />
              <span class="sr-only">{{ row.label }}</span>
            } @else {
              {{ row.label }}
            }
          </th>
          @for (count of row.counts; track $index) {
            <td [class.enough]="outlook().need > 0 && count >= outlook().need">{{ count }}</td>
          }
        </tr>
      }
    </tbody>
  </table>`,
  styles: `
    :host {
      display: block;
    }
    table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 3px;
      table-layout: fixed;
      font-variant-numeric: tabular-nums;
      line-height: 1.1;
      text-align: center;
    }
    th,
    td {
      padding: 2px;
      border-radius: 7px;
      font-size: 17px;
      font-weight: 700;
    }
    td {
      background: var(--paper);
    }
    td.enough {
      background: #ffe27a;
      box-shadow: inset 0 0 0 2px #b8770c;
    }
    .moon {
      color: #2f3f78;
      font-size: 14px;
      white-space: nowrap;
    }
    svg {
      width: 12px;
      height: 12px;
      fill: #2f3f78;
    }
    th:first-child {
      width: 25%;
      font-size: 14px;
      font-weight: 600;
      text-align: left;
    }
    app-farm-good,
    app-farm-beast {
      display: inline-block;
      width: 24px;
      vertical-align: middle;
    }
    app-farm-beast {
      width: 28px;
    }
    .more {
      font-size: 18px;
    }
    th:first-child:has(.more) {
      white-space: nowrap;
    }
    @media (orientation: landscape) and (max-height: 420px) {
      table {
        border-spacing: 2px;
        line-height: 1;
      }
      th,
      td {
        padding: 1px;
        font-size: 15px;
      }
      th:first-child {
        width: 27%;
        font-size: 12px;
      }
      app-farm-good,
      app-farm-beast {
        width: 20px;
      }
      .more {
        font-size: 14px;
      }
    }
    @media (orientation: landscape) and (max-height: 350px) {
      table {
        border-spacing: 1px 2px;
      }
      th:first-child {
        width: 31%;
        white-space: nowrap;
      }
    }
  `,
})
export class FarmForecast {
  private readonly i = inject(LocaleService);
  readonly outlook = input.required<Outlook>();
  protected t(key: FarmMessageKey) {
    return farmText(this.i.locale(), key);
  }
}
