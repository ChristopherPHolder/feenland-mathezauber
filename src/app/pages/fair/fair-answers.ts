import { Component, computed, inject, input, output } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { ballArt, wordArt, type Art } from './fair-art';
import { FairArt } from './fair-art-view';
import { fairText } from './fair-messages';
import { bagArt } from './fair-pictures';
import { answersOf, type Answer, type Task } from './fair-tasks';
import { faceSign } from './fair-twists';
import { FairWords } from './fair-words';

/** The answers of a turn: a picture with its word, two things and "the same", or numbers. */
@Component({
  selector: 'app-fair-answers',
  imports: [FairArt],
  template: `<div class="answers" role="group" [attr.aria-label]="label()">
    @for (item of items(); track item.answer) {
      <button
        type="button"
        class="answer"
        [class.number]="item.number"
        [class.signed]="item.sign"
        [disabled]="disabled()"
        (click)="choose.emit(item.answer)"
      >
        @if (item.art; as art) {
          <app-fair-art [art]="art" />
        } @else if (item.answer === 'same') {
          <span class="equals" aria-hidden="true">=</span>
        } @else if (item.sign) {
          <span class="sign" aria-hidden="true">{{ item.sign }}</span>
        }
        <span class="word">{{ item.text }}</span>
        @if (item.note) {
          <span class="note">{{ item.note }}</span>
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
      min-height: 92px;
      padding: 6px 4px;
      border: 0;
      border-radius: var(--radius-tile);
      background: var(--paper);
      color: var(--ink);
      font: inherit;
      cursor: pointer;
      box-shadow:
        inset 0 0 0 2px #c3aee6,
        0 4px 0 #a98fd3;
    }
    app-fair-art,
    .equals {
      width: 46px;
      height: 46px;
    }
    .equals {
      display: grid;
      place-items: center;
      font-size: 44px;
      font-weight: 700;
      line-height: 1;
      color: #4d2d85;
    }
    .sign {
      padding: 0 0.45em;
      border-radius: 0.4em;
      background: #ffdf8a;
      color: #2a1d52;
      font-size: 24px;
      font-weight: 700;
      line-height: 1.5;
      white-space: nowrap;
    }
    .word {
      max-width: 100%;
      font-size: 18px;
      font-weight: 600;
      line-height: 1.15;
      text-align: center;
      overflow-wrap: anywhere;
      hyphens: auto;
    }
    .number .word {
      font-size: 34px;
      font-variant-numeric: tabular-nums;
    }
    .note {
      font-size: 13px;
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
    @media (max-width: 400px) {
      .word {
        font-size: 16px;
      }
    }
    @media (orientation: landscape) and (max-height: 520px) {
      .answers {
        grid-auto-flow: row;
        gap: 7px;
      }
      .answer {
        display: grid;
        grid-template-columns: 40px minmax(0, 1fr);
        column-gap: 8px;
        justify-items: start;
        min-height: 50px;
        padding: 3px 10px;
      }
      .answer.number {
        grid-template-columns: minmax(0, 1fr);
        justify-items: center;
        min-height: 44px;
      }
      .number .word {
        font-size: 26px;
      }
      .answer.signed {
        grid-template-columns: 78px minmax(0, 1fr);
      }
      .sign {
        grid-row: 1 / span 2;
        font-size: 21px;
      }
      app-fair-art,
      .equals {
        grid-row: 1 / span 2;
        width: 38px;
        height: 38px;
        font-size: 36px;
      }
      .word {
        align-self: center;
        text-align: start;
        font-size: 17px;
      }
      .word:last-child {
        grid-row: 1 / span 2;
      }
      .note {
        text-align: start;
      }
      .answers:has(.number:nth-child(4)) {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
  `,
})
export class FairAnswers {
  private readonly i = inject(LocaleService);
  readonly task = input.required<Task>();
  readonly disabled = input(false);
  readonly choose = output<Answer>();

  protected readonly label = computed(() => fairText(this.i.locale(), 'answers'));
  protected readonly items = computed(() => {
    const task = this.task();
    const words = new FairWords(this.i.locale());
    const number = (answer: Answer) =>
      typeof answer === 'number' || (task.kind === 'dice' && answer !== 'same');
    return answersOf(task).map((answer) => ({
      answer,
      text: words.answer(task, answer),
      number: number(answer),
      art: this.picture(task, answer),
      sign:
        task.kind === 'faces' && (answer === 'left' || answer === 'right')
          ? faceSign(task[answer])
          : '',
      note: answer === 'possible' ? fairText(this.i.locale(), 'possibleNote') : '',
    }));
  });

  private picture(task: Task, answer: Answer): Art | null {
    if (answer === 'impossible' || answer === 'possible' || answer === 'certain')
      return wordArt(answer);
    if (answer !== 'left' && answer !== 'right') return null;
    if (task.kind === 'more' || task.kind === 'spin') return ballArt(task[answer]);
    if (task.kind === 'bags' || task.kind === 'which')
      return bagArt(task.bags[answer === 'left' ? 0 : 1], true, 0);
    return null;
  }
}
