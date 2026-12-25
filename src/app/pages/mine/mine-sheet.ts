import { Component, computed, input, output } from '@angular/core';
import type { Place, WrittenColumn } from './mine-math';

/** What the page says for one column: its name and what tapping its mark or its digit does. */
export interface SheetWords {
  /** Adding: "Write a 1 above the tens". */
  readonly carry: (place: Place) => string;
  /** Taking away: "Crack a ten". */
  readonly crack: (place: Place) => string;
}

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

/**
 * The written sum as the child works it out, on squared paper beside ten digit keys. A digit
 * goes under the lit column. Adding has an empty box over every column but the ones, for the
 * small 1; taking away has the first number's digits to tap, which crosses one out. Every box
 * and digit can be tapped at any time, so nothing on the sheet says where a ten belongs. Under
 * the keys a corner of the cloth lifts for a look at the gems.
 */
@Component({
  selector: 'app-mine-sheet',
  template: `
    <div class="sheet" [style.--cols]="cells().length" role="group" [attr.aria-label]="label()">
      <span
        class="band"
        [class.is-calling]="guided()"
        [style.grid-column]="cells().length - active() + 1"
        [hidden]="active() >= cells().length"
      ></span>
      @for (cell of cells(); track cell.place; let index = $index) {
        @if (op() === '−') {
          <span class="mark new" [style.grid-area]="'1/' + (index + 2)">{{
            cell.rewritten ?? ''
          }}</span>
        } @else if (cell.place > 0) {
          <button
            type="button"
            class="mark box"
            [class.is-shimmer]="shimmer() === cell.place"
            [style.grid-area]="'1/' + (index + 2)"
            [attr.aria-label]="(cell.carry ? cell.carry + ': ' : '') + words().carry(cell.place)"
            [attr.aria-pressed]="cell.carry > 0"
            (click)="carry.emit(cell.place)"
          >
            {{ cell.carry || '' }}
          </button>
        }
        @if (op() === '−' && cell.place > 0) {
          <button
            type="button"
            class="digit tap"
            [class.crossed]="cell.rewritten !== null"
            [class.is-shimmer]="shimmer() === cell.place"
            [style.grid-area]="'2/' + (index + 2)"
            [attr.aria-label]="cell.top + ': ' + words().crack(cell.place)"
            (click)="crack.emit(cell.place)"
          >
            {{ cell.top }}
          </button>
        } @else {
          <span
            class="digit"
            [class.crossed]="cell.rewritten !== null"
            [style.grid-area]="'2/' + (index + 2)"
            >{{ cell.top }}</span
          >
        }
        <span class="digit" [style.grid-area]="'3/' + (index + 2)">{{ cell.bottom ?? '' }}</span>
        <span
          class="answer"
          [class.is-in]="written()[cell.place] !== undefined"
          [style.grid-area]="'5/' + (index + 2)"
          >{{ written()[cell.place] ?? '' }}</span
        >
      }
      <span class="digit op">{{ op() }}</span>
      <span class="rule"></span>
    </div>
    @if (done()) {
      <div class="after"><ng-content /></div>
    } @else {
      <div class="keys" role="group" [attr.aria-label]="keysLabel()">
        @for (digit of digits; track digit) {
          <button type="button" class="key" (click)="digitTap.emit(digit)">{{ digit }}</button>
        }
        <button
          type="button"
          class="key peek"
          [attr.aria-pressed]="peeking()"
          (click)="peek.emit()"
        >
          <svg viewBox="0 0 32 24" aria-hidden="true">
            <path class="gem" d="m16 5 7 6-7 9-7-9z" />
            <path class="gem-line" d="M9 11h14M16 5l-3 6 3 9 3-9z" />
          </svg>
          <span>{{ peekLabel() }}</span>
        </button>
        <button type="button" class="key" (click)="digitTap.emit(0)">0</button>
      </div>
    }
  `,
  styleUrl: './mine-sheet.css',
})
export class MineSheet {
  /** The columns, ones first, as `writtenColumns` marks them. */
  readonly columns = input.required<readonly WrittenColumn[]>();
  readonly op = input.required<'+' | '−'>();
  /** The digits under the line, ones first. */
  readonly written = input.required<readonly number[]>();
  /** The column the next digit goes in, lit by a band. */
  readonly active = input.required<number>();
  readonly label = input.required<string>();
  readonly keysLabel = input.required<string>();
  readonly peekLabel = input.required<string>();
  readonly words = input.required<SheetWords>();
  /** A box or digit that glows after a slip, by its column. */
  readonly shimmer = input<Place | null>(null);
  readonly peeking = input(false);
  /** The first orders, and after some quiet seconds: the lit column pulses. */
  readonly guided = input(false);
  /** The sum is done: what the page puts inside stands in place of the keys. */
  readonly done = input(false);

  readonly digitTap = output<number>();
  readonly carry = output<Place>();
  readonly crack = output<Place>();
  readonly peek = output<void>();

  protected readonly digits = DIGITS;
  /** Biggest place first, like the digits of a number. */
  protected readonly cells = computed(() => [...this.columns()].reverse());
}
