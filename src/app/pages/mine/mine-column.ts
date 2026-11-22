import { Component, computed, input } from '@angular/core';
import type { WrittenColumn } from './mine-math';

/**
 * The order as a written column sum, the way it is done on paper: biggest place on the left,
 * the operator in front of the second number, a rule and an answer row. It follows the child's
 * own taps: a fuse writes the small carried 1 over the next column, a crack crosses the digit
 * out and writes the new one over it. The answer row stays empty until the child types or the
 * cart is sent; this component never works anything out.
 */
@Component({
  selector: 'app-mine-column',
  template: `
    <div class="sheet" [style.--cols]="cells().length + 1">
      <span class="op-cell" aria-hidden="true"></span>
      @for (cell of cells(); track cell.place) {
        <span class="mark" [attr.data-place]="cell.place">
          @if (cell.rewritten !== null) {
            <span class="new">{{ cell.rewritten }}</span>
          } @else if (cell.carry) {
            <span class="carry">{{ cell.carry }}</span>
          }
        </span>
      }
      <span class="op-cell"></span>
      @for (cell of cells(); track cell.place) {
        <span class="digit" [class.crossed]="cell.rewritten !== null">{{ cell.top ?? '' }}</span>
      }
      <span class="op-cell op">{{ op() }}</span>
      @for (cell of cells(); track cell.place) {
        <span class="digit">{{ cell.bottom ?? '' }}</span>
      }
      <span class="rule"></span>
      <span class="op-cell"></span>
      @for (cell of cells(); track cell.place; let index = $index) {
        <span class="answer" [class.solved]="solved()">{{ answerDigits()[index] }}</span>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      flex: none;
      --digit: 30px;
      font-variant-numeric: tabular-nums;
      line-height: 1;
    }
    .sheet {
      display: grid;
      grid-template-columns: repeat(var(--cols), calc(var(--digit) * 0.9));
      grid-auto-rows: auto;
      justify-items: center;
      align-items: end;
      row-gap: 2px;
      font-weight: 600;
    }
    .mark {
      height: calc(var(--digit) * 0.55);
      font-size: calc(var(--digit) * 0.5);
      color: var(--pink-deep);
    }
    .carry,
    .new {
      display: inline-block;
    }
    .digit,
    .op-cell {
      font-size: var(--digit);
      color: var(--ink);
    }
    .op {
      color: var(--mine-ink, #3a2160);
    }
    .digit.crossed {
      text-decoration: line-through 3px var(--pink-deep);
    }
    .rule {
      grid-column: 1 / -1;
      justify-self: stretch;
      height: 3px;
      border-radius: 2px;
      background: var(--ink);
    }
    .answer {
      display: grid;
      place-items: center;
      width: calc(var(--digit) * 0.82);
      height: calc(var(--digit) * 1.08);
      border: 2px dashed #b9a9cf;
      border-radius: 6px;
      background: var(--paper);
      font-size: calc(var(--digit) * 0.9);
      color: var(--ink);
    }
    .answer.solved {
      border: 2px solid var(--success);
      background: var(--success-ground);
    }
    @media (prefers-reduced-motion: no-preference) {
      .carry,
      .new {
        animation: write 0.45s cubic-bezier(0.3, 1.6, 0.5, 1) both;
      }
    }
    :host-context(.calm-motion) .carry,
    :host-context(.calm-motion) .new {
      animation: none;
    }
    @keyframes write {
      from {
        scale: 0.2;
        translate: 0 60%;
        opacity: 0;
      }
    }
  `,
})
export class MineColumn {
  /** The columns, ones first, as `writtenColumns` marks them. */
  readonly columns = input.required<readonly WrittenColumn[]>();
  readonly op = input.required<'+' | '−'>();
  /** What goes in the answer row: the typed digits, the answer once sent, or nothing. */
  readonly answer = input('');
  readonly solved = input(false);

  /**
   * Biggest place first, like the digits of a number. A typed answer longer than the sum gets
   * blank columns on the left, so every digit the child typed stays visible.
   */
  protected readonly cells = computed(() => {
    const columns = this.columns();
    const extra = Math.max(0, this.answer().length - columns.length);
    const blank = Array.from({ length: extra }, (_, index) => ({
      place: columns.length + extra - 1 - index,
      top: null,
      bottom: null,
      carry: 0,
      rewritten: null,
    }));
    return [...blank, ...[...columns].reverse()];
  });
  /** The answer's digits right-aligned under the columns; empty boxes before it is typed. */
  protected readonly answerDigits = computed(() => {
    const digits = this.answer().split('');
    return [...Array<string>(this.cells().length - digits.length).fill(''), ...digits];
  });
}
