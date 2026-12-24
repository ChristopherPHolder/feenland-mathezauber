import { Component, computed, inject, input, output } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { PastureIcon } from './pasture-icon';
import { pastureText } from './pasture-messages';
import { colOf, rowOf, trimmed, type Cells, type Grid } from './pasture-shapes';
import { answersOf, askOf, type Answer, type Task } from './pasture-tasks';
import { PastureWords } from './pasture-words';

interface Mini {
  readonly box: string;
  readonly d: string;
}
/** A meadow as a small picture on a button. */
function mini(grid: Grid, cells: Cells): Mini {
  const { grid: own, cells: grass } = trimmed(grid, cells);
  const size = Math.max(own.cols, own.rows);
  const [dx, dy] = [(size - own.cols) / 2, (size - own.rows) / 2];
  return {
    box: `-0.2 -0.2 ${size + 0.4} ${size + 0.4}`,
    d: grass.map((cell) => `M${colOf(own, cell) + dx} ${rowOf(own, cell) + dy}h1v1h-1z`).join(''),
  };
}

/** The answers: numbers with a tile or a piece of fence, or two meadows and "the same". */
@Component({
  selector: 'app-pasture-answers',
  imports: [PastureIcon],
  template: `<div class="answers" role="group" [attr.aria-label]="label()">
    @for (item of items(); track item.answer) {
      <button
        type="button"
        class="answer"
        [class.number]="item.number"
        [disabled]="disabled()"
        [attr.aria-label]="item.text"
        (click)="choose.emit(item.answer)"
      >
        @if (item.number) {
          <app-pasture-icon [kind]="icon()" />
          <span class="value">{{ item.answer }}</span>
        } @else {
          @if (item.mini; as mini) {
            <svg class="mini" [attr.viewBox]="mini.box" aria-hidden="true">
              <path [attr.d]="mini.d" />
            </svg>
          } @else {
            <span class="equals" aria-hidden="true">=</span>
          }
          <span class="word">{{ item.text }}</span>
        }
      </button>
    }
  </div>`,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .answers {
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: minmax(0, 1fr);
      gap: 8px;
    }
    .answer {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2px;
      min-width: 0;
      min-height: 88px;
      padding: 6px 4px;
      border: 0;
      border-radius: var(--radius-tile);
      background: var(--paper);
      color: var(--ink);
      font: inherit;
      cursor: pointer;
      box-shadow:
        inset 0 0 0 2px #c9a878,
        0 4px 0 #a87a45;
    }
    app-pasture-icon {
      width: 34px;
      height: 34px;
    }
    .mini,
    .equals {
      width: 48px;
      height: 48px;
    }
    .mini path {
      fill: #6cc458;
      stroke: #2f7a35;
      stroke-width: 0.13;
    }
    .equals {
      display: grid;
      place-items: center;
      font-size: 42px;
      font-weight: 700;
      line-height: 1;
      color: #7a4b1e;
    }
    .value {
      font-size: 34px;
      font-weight: 700;
      line-height: 1.1;
      font-variant-numeric: tabular-nums;
    }
    .word {
      max-width: 100%;
      font-size: 18px;
      font-weight: 600;
      line-height: 1.15;
      text-align: center;
    }
    .answer[disabled] {
      opacity: 0.6;
      cursor: default;
    }
    .answer:active:not([disabled]) {
      translate: 0 3px;
    }
    .answer:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 3px;
    }
    @media (orientation: landscape) and (max-height: 520px) {
      .answers {
        grid-auto-flow: row;
        gap: 7px;
      }
      .answers:has(.number:nth-child(4)) {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .answer {
        flex-direction: row;
        gap: 10px;
        min-height: 48px;
        padding: 3px 10px;
      }
      app-pasture-icon {
        width: 28px;
        height: 28px;
      }
      .value {
        font-size: 28px;
      }
      .mini,
      .equals {
        width: 36px;
        height: 36px;
        font-size: 34px;
      }
      .word {
        flex: 1;
        text-align: start;
        font-size: 17px;
      }
    }
  `,
})
export class PastureAnswers {
  private readonly i = inject(LocaleService);
  readonly task = input.required<Task>();
  readonly disabled = input(false);
  readonly choose = output<Answer>();

  protected readonly label = computed(() => pastureText(this.i.locale(), 'answers'));
  protected readonly icon = computed(() => {
    const what = askOf(this.task())?.what;
    return what === 'fence' || what === 'missing' ? 'fence' : 'tile';
  });
  protected readonly items = computed(() => {
    const task = this.task();
    const words = new PastureWords(this.i.locale());
    const what = askOf(task)?.what ?? 'tiles';
    return answersOf(task).map((answer) => ({
      answer,
      text: words.answer(what, answer),
      number: typeof answer === 'number',
      mini:
        task.kind === 'compare' && (answer === 'left' || answer === 'right')
          ? mini(task.grid, task[answer])
          : null,
    }));
  });
}
