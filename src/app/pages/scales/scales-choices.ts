import { Component, computed, inject, input, output } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { ScalesItem } from './scales-art';
import type { BalanceTask, OrderTask, Side, TradeFact } from './scales-levels';
import { type LineState, weighedEnough } from './scales-line';
import { formatAmount } from './scales-math';
import { scalesText, ScalesMessageKey } from './scales-messages';

/** The words of the controls below, in the child's language. */
function words() {
  const locale = inject(LocaleService);
  return (key: ScalesMessageKey, values: Record<string, string | number> = {}) =>
    scalesText(locale.locale(), key, values);
}

/**
 * What one thing weighs in smaller things, as pictures: one pumpkin = three honey jars. It hangs
 * over the kitchen where other lines have their recipe card.
 */
@Component({
  selector: 'app-scales-facts',
  imports: [ScalesItem],
  template: `
    @for (fact of facts(); track $index) {
      <p class="fact">
        <span class="sr-only">{{
          t('factSr', { a: t(fact.item), n: fact.count, b: t(fact.as) })
        }}</span>
        <span class="side" aria-hidden="true"><app-scales-item [item]="fact.item" /></span>
        <span class="same" aria-hidden="true">=</span>
        <span class="side" aria-hidden="true">
          @for (one of many(fact.count); track $index) {
            <app-scales-item [item]="fact.as" />
          }
        </span>
      </p>
    }
  `,
  styles: `
    :host {
      display: grid;
      justify-items: start;
      gap: 6px;
    }
    .fact {
      display: flex;
      align-items: center;
      gap: 6px;
      margin: 0;
      padding: 4px 10px;
      border-radius: var(--radius-chip);
      background: var(--parchment);
      box-shadow:
        inset 0 0 0 2px var(--parchment-deep),
        0 3px 8px #4a342433;
      font-size: clamp(15px, 2.2vw, 20px);
    }
    .side {
      display: flex;
    }
    .side + .same,
    .same {
      font-size: 1.3em;
      font-weight: 700;
    }
  `,
})
export class ScalesFacts {
  readonly facts = input.required<readonly TradeFact[]>();
  protected readonly t = words();
  protected many(count: number) {
    return Array.from({ length: count }, (_, index) => index);
  }
}

/**
 * Which is the heaviest of all? The upper row puts two things at a time on the pans; the lower
 * row says which one it is, once enough of them were weighed for anybody to know.
 */
@Component({
  selector: 'app-scales-sorter',
  imports: [ScalesItem],
  template: `
    <p class="title" id="scales-sorter-weigh">{{ t('onThePans') }}</p>
    <div class="row" role="group" aria-labelledby="scales-sorter-weigh">
      @for (thing of task().things; track thing.item; let index = $index) {
        <button
          type="button"
          class="put"
          [class.hop]="guide() === 'weights' && !full()"
          [attr.aria-pressed]="on(index)"
          [disabled]="full() && !on(index)"
          (click)="put.emit(index)"
        >
          <app-scales-item [item]="thing.item" />{{ t(thing.item) }}
        </button>
      }
    </div>
    <p class="title" id="scales-sorter-pick">
      {{ t(heaviest() ? 'theHeaviest' : 'theLightest') }}
    </p>
    <div class="row" role="group" aria-labelledby="scales-sorter-pick">
      @for (thing of task().things; track thing.item; let index = $index) {
        <button
          type="button"
          class="choose"
          [class.hop]="guide() === 'pick'"
          [attr.aria-label]="t(thing.item)"
          [disabled]="!enough()"
          (click)="choose.emit(index)"
        >
          <app-scales-item [item]="thing.item" />
        </button>
      }
    </div>
  `,
  styleUrl: './scales-choices.css',
})
export class ScalesSorter {
  readonly task = input.required<OrderTask>();
  readonly line = input.required<LineState>();
  /** Which controls hop to show what to tap next. */
  readonly guide = input<string | null>(null);
  readonly put = output<number>();
  readonly choose = output<number>();
  protected readonly t = words();
  protected readonly heaviest = computed(() => this.task().ask === 'heaviest');
  protected readonly full = computed(() => !this.line().pans.includes(null));
  protected readonly enough = computed(() => weighedEnough(this.line()));
  protected on(index: number) {
    return this.line().pans.includes(index);
  }
}

/** Both pans side by side, with every weight under each: a weight lies on one of them or on none. */
@Component({
  selector: 'app-scales-pans',
  imports: [ScalesItem],
  template: `
    @for (side of sides; track side) {
      <div class="pan" role="group" [attr.aria-label]="t(side === 'left' ? 'leftPan' : 'rightPan')">
        <p class="title" aria-hidden="true">
          @if (side === task().side) {
            {{ t(side === 'left' ? 'leftPan' : 'rightPan') }}
          } @else {
            <app-scales-item [item]="task().item" />+
          }
        </p>
        <div class="row weights-row">
          @for (size of task().sizes; track size) {
            <button
              type="button"
              class="lay"
              [class.hop]="guide() === 'weights'"
              [attr.aria-pressed]="lies(size, side)"
              (click)="lay.emit({ size, side })"
            >
              {{ amount(size) }}
            </button>
          }
        </div>
      </div>
    }
  `,
  styleUrl: './scales-choices.css',
  host: { class: 'is-pans' },
})
export class ScalesPans {
  private readonly i = inject(LocaleService);
  readonly task = input.required<BalanceTask>();
  readonly line = input.required<LineState>();
  readonly guide = input<string | null>(null);
  readonly lay = output<{ size: number; side: Side }>();
  protected readonly t = words();
  protected readonly sides: readonly Side[] = ['left', 'right'];
  protected lies(size: number, side: Side) {
    const line = this.line();
    return (side === this.task().side ? line.placed : line.across).includes(size);
  }
  protected amount(size: number) {
    return formatAmount(size, 'kg', this.i.locale());
  }
}
