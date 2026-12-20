import { Component, computed, input } from '@angular/core';
import { count, percent } from './usage-format';

export interface CountItem {
  readonly label: string;
  readonly count: number;
}

/** A short ranked list (devices, countries…) with a thin bar and its share of all visits. */
@Component({
  selector: 'app-count-list',
  template: `<h3>{{ title() }}</h3>
    @if (items().length) {
      <ul role="list">
        @for (item of items(); track item.label) {
          <li>
            <span class="label">{{ item.label }}</span>
            <span class="value"
              >{{ n(item.count) }} <span class="share">{{ pct(item.count, total()) }}</span></span
            >
            <span class="bar" aria-hidden="true"
              ><span [style.width.%]="(item.count / max()) * 100"></span
            ></span>
          </li>
        }
      </ul>
    } @else {
      <p class="empty">Nothing yet</p>
    }`,
  styles: `
    :host {
      display: block;
    }
    h3 {
      margin: 0 0 var(--space-small);
      color: var(--ink);
      font-size: 17px;
    }
    ul {
      display: grid;
      gap: 10px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 4px 8px;
      font-size: 15px;
    }
    .label {
      min-width: 0;
      overflow-wrap: anywhere;
      color: var(--ink);
    }
    .value {
      color: var(--ink);
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    .share {
      display: inline-block;
      min-width: 3.2em;
      color: var(--muted);
      font-weight: 400;
      text-align: right;
    }
    .bar {
      grid-column: 1 / -1;
      height: 6px;
      border-radius: 3px;
      background: #eef3fa;
    }
    .bar span {
      display: block;
      height: 100%;
      min-width: 2px;
      border-radius: 3px;
      background: #257de0;
    }
    .empty {
      margin: 0;
      color: var(--muted);
    }
  `,
})
export class CountList {
  readonly title = input.required<string>();
  readonly items = input.required<readonly CountItem[]>();
  /** What the shares are of; defaults to the listed counts' sum. */
  readonly of = input<number | null>(null);
  protected readonly total = computed(
    () => this.of() ?? this.items().reduce((sum, item) => sum + item.count, 0),
  );
  protected readonly max = computed(() => Math.max(1, ...this.items().map((item) => item.count)));
  protected readonly n = count;
  protected readonly pct = percent;
}
