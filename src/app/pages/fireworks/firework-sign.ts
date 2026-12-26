import { Component, computed, inject, input } from '@angular/core';
import { LocaleService } from '../../core/locale';
import type { Pattern } from './firework-levels';
import { fireworkText } from './firework-messages';

/** The kinds that ask something of their own, and so have a sign. */
export const SIGNS: readonly string[] = ['stars', 'hidden', 'turns', 'out', 'in', 'longer'];

/**
 * The sign over the sky of a firework that asks something of its own, as a picture: only the
 * stars, how many there are in all, the first or the second rocket, out of the cloud or into it,
 * what the longer row has more. Other fireworks have none. Decorative: the status line asks the
 * same in words.
 */
@Component({
  selector: 'app-firework-sign',
  host: { 'aria-hidden': 'true', '[class.is-empty]': '!shown()' },
  template: `
    @switch (pattern().kind) {
      @case ('stars') {
        <svg viewBox="0 0 74 30">
          <path
            class="star"
            d="M15.0 3.0L18.3 11.5L27.4 12.0L20.3 17.7L22.6 26.5L15.0 21.6L7.4 26.5L9.7 17.7L2.6 12.0L11.7 11.5z"
          />
          <circle class="round" cx="57" cy="15" r="9" />
          <path class="no" d="M44 27 70 3" />
        </svg>
      }
      @case ('hidden') {
        <span>{{ all() }}</span>
      }
      @case ('turns') {
        <svg viewBox="0 0 74 30">
          <circle class="turn" [class.on]="step() === 0" cx="16" cy="15" r="11" />
          <path class="line" d="M37 8v14M30 15h14" />
          <circle class="turn" [class.on]="step() === 1" cx="58" cy="15" r="11" />
        </svg>
      }
      @case ('out') {
        <svg viewBox="0 0 44 36">
          <path class="cloud" d="M10 20a7 7 0 0 1 1-13.9 11 11 0 0 1 21-1A7.5 7.5 0 0 1 34 20z" />
          <path class="line" d="M22 15v17M15 26l7 7 7-7" />
        </svg>
      }
      @case ('in') {
        <svg viewBox="0 0 44 36">
          <path class="cloud" d="M10 34a7 7 0 0 1 1-13.9 11 11 0 0 1 21-1A7.5 7.5 0 0 1 34 34z" />
          <path class="line" d="M22 2v19M15 15l7 7 7-7" />
        </svg>
      }
      @case ('longer') {
        <svg viewBox="0 0 74 30">
          <path class="bar" d="M5 8h36M5 22h36" />
          <path class="more" d="M47 8h22" />
        </svg>
      }
    }
  `,
  styles: `
    :host {
      display: block;
      padding: 5px 14px;
      border-radius: var(--radius-pill);
      background: var(--paper);
      box-shadow: 0 3px 10px #0c082080;
      color: var(--ink);
      font-size: clamp(18px, 3.4vmin, 26px);
      font-weight: 600;
      line-height: 1.25;
      white-space: nowrap;
    }
    :host(.is-empty) {
      display: none;
    }
    svg {
      display: block;
      height: clamp(26px, 4.6vmin, 38px);
    }
    .star {
      fill: #ffc93c;
      stroke: #8a5a00;
      stroke-width: 2;
      stroke-linejoin: round;
    }
    .round {
      fill: #d9d2ee;
      stroke: #6d6690;
      stroke-width: 2;
    }
    .no,
    .line {
      fill: none;
      stroke: #b4006b;
      stroke-width: 4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .cloud {
      fill: #d9d2ee;
      stroke: #6d6690;
      stroke-width: 2;
    }
    .turn {
      fill: #fff;
      stroke: #6d6690;
      stroke-width: 2.5;
    }
    .turn.on {
      fill: #ffc93c;
      stroke: #8a5a00;
    }
    .bar,
    .more {
      fill: none;
      stroke: #6d6690;
      stroke-width: 9;
      stroke-linecap: round;
      stroke-dasharray: 0.1 12;
    }
    .more {
      stroke: #b4006b;
    }
  `,
})
export class FireworkSign {
  private readonly i = inject(LocaleService);
  readonly pattern = input.required<Pattern>();
  readonly step = input<0 | 1>(0);

  protected readonly shown = computed(() => SIGNS.includes(this.pattern().kind));
  protected readonly all = computed(() =>
    fireworkText(this.i.locale(), 'inAll', { n: this.pattern().total ?? 0 }),
  );
}
