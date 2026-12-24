import { Component, computed, inject, input, output } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { CRITTERS } from './clock-frame';
import { clockText, type ClockMessageKey } from './clock-messages';
import type { EventId } from './clock-stages';
import { type Visit, visitText } from './clock-visits';

/**
 * The three visitors of an "in order" turn: a button each with a face, a name and a time. The
 * child taps them from the first to the last; whoever is placed wears their number.
 */
@Component({
  selector: 'app-clock-visitors',
  template: `<div class="visitors" role="group" [attr.aria-label]="t('visitorsLabel')">
    @for (row of rows(); track row.friend) {
      <button
        type="button"
        class="visitor"
        [class.placed]="row.place"
        [class.is-guided]="guided() && !row.place"
        [disabled]="!!row.place"
        [style.--body]="row.look.body"
        [style.--accent]="row.look.accent"
        (click)="tap.emit(row.friend)"
      >
        <span class="face" aria-hidden="true"></span>
        <span class="copy">
          <span class="name">{{ row.name }}</span>
          <span class="when"
            >{{ row.time }}
            @if (row.part) {
              <span class="part">{{ row.part }}</span>
            }
          </span>
        </span>
        <span class="place" aria-hidden="true">{{ row.place || '' }}</span>
        @if (row.place) {
          <span class="sr-only">{{ t('visitorPlace', { n: row.place }) }}</span>
        }
      </button>
    }
  </div>`,
  styles: `
    .visitors {
      display: grid;
      gap: 8px;
    }
    .visitor {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) 34px;
      align-items: center;
      gap: 12px;
      min-height: 60px;
      padding: 6px 12px;
      border: 0;
      border-radius: var(--radius-tile);
      background: var(--paper);
      box-shadow:
        inset 0 0 0 2px #c9b8ff,
        0 4px 0 #8f7cc8;
      color: var(--ink);
      font: 600 17px var(--font-sans);
      text-align: start;
      touch-action: manipulation;
      cursor: pointer;
    }
    .visitor:active {
      transform: translateY(3px);
    }
    .visitor.placed {
      background: #e2f4e4;
      box-shadow: inset 0 0 0 2px #3b8a4c;
      cursor: default;
    }
    .visitor:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 3px;
    }
    .face {
      width: 40px;
      height: 40px;
      border: 2px solid var(--ink);
      border-radius: 50%;
      background:
        radial-gradient(circle at 34% 42%, var(--ink) 0 2.6px, #fff 3px 6px, transparent 6.5px),
        radial-gradient(circle at 66% 42%, var(--ink) 0 2.6px, #fff 3px 6px, transparent 6.5px),
        radial-gradient(circle at 50% 72%, var(--accent) 0 3.6px, transparent 4px), var(--body);
    }
    .copy {
      display: grid;
    }
    .name {
      color: var(--muted);
      font-size: 14px;
    }
    .when {
      font-size: 23px;
      font-variant-numeric: tabular-nums;
      line-height: 1.15;
    }
    .part {
      font-size: 17px;
    }
    .place {
      display: grid;
      place-items: center;
      width: 34px;
      height: 34px;
      border: 2px dashed #b8acd8;
      border-radius: 50%;
      font-size: 19px;
    }
    .placed .place {
      border: 0;
      background: #2f7a40;
      color: #fff;
    }
    .is-guided {
      outline: 4px solid var(--gold);
      outline-offset: 1px;
    }
    @media (orientation: portrait) and (max-height: 700px) {
      .visitors {
        gap: 7px;
      }
      .visitor {
        min-height: 48px;
        padding: 2px 10px;
      }
      .face {
        width: 34px;
        height: 34px;
      }
      .name {
        font-size: 13px;
        line-height: 1.2;
      }
      .when {
        font-size: 19px;
      }
      .part {
        font-size: 15px;
      }
    }
    @media (orientation: landscape) and (max-height: 520px) {
      .visitors {
        gap: 6px;
      }
      .visitor {
        min-height: 44px;
        padding: 0 10px;
      }
      .face {
        width: 30px;
        height: 30px;
      }
      .copy {
        grid-template-columns: minmax(0, 1fr) auto;
        align-items: center;
        gap: 8px;
      }
      .when {
        font-size: 18px;
        white-space: nowrap;
      }
      .part {
        font-size: 15px;
      }
    }
  `,
})
export class ClockVisitors {
  private readonly i = inject(LocaleService);
  readonly visits = input.required<readonly Visit[]>();
  /** Who has been placed, from the first of the day. */
  readonly placed = input.required<readonly EventId[]>();
  readonly guided = input(false);
  readonly tap = output<EventId>();

  protected readonly rows = computed(() =>
    this.visits().map((visit) => ({
      friend: visit.friend,
      look: CRITTERS[visit.friend],
      name: this.t(`fr_${visit.friend}` as ClockMessageKey),
      place: this.placed().indexOf(visit.friend) + 1,
      ...visitText(this.i.locale(), visit),
    })),
  );

  protected t(key: ClockMessageKey, values: Record<string, string | number> = {}) {
    return clockText(this.i.locale(), key, values);
  }
}
