import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { NumberPad } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { sumLine } from './carpet-frames';
import { carpetText, type CarpetMessageKey } from './carpet-messages';
import { chunksFor, foldLines, type Answers, type Ask, type Pair, type Task } from './carpet-tasks';

/** What the child does at the desk. */
export type Move =
  | { readonly do: 'answer'; readonly value: number }
  /** Moves the fold by so many places. */
  | { readonly do: 'slide'; readonly by: number };

/** Longest number a child ever types here: 98 strips of 9 knots. */
const DIGITS = 3;

/** The buttons of a turn: where to fold, which pieces, and the pad for every number. */
@Component({
  selector: 'app-carpet-desk',
  imports: [NumberPad],
  template: `
    @switch (ask()) {
      @case ('fold') {
        <div class="folding">
          <button
            type="button"
            class="nudge"
            [disabled]="disabled() || atStart()"
            [attr.aria-label]="t('foldLess')"
            (click)="move.emit({ do: 'slide', by: -1 })"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <p class="halves">
            <span class="half first">{{ hold() }} {{ times() }} {{ task().knots }}</span>
            <span aria-hidden="true">+</span>
            <span class="half second"
              >{{ task().strips - hold() }} {{ times() }} {{ task().knots }}</span
            >
          </p>
          <button
            type="button"
            class="nudge"
            [disabled]="disabled() || atEnd()"
            [attr.aria-label]="t('foldMore')"
            (click)="move.emit({ do: 'slide', by: 1 })"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </button>
          <button type="button" class="fold" [disabled]="disabled()" (click)="answer(hold())">
            {{ t('foldHere') }}
          </button>
        </div>
      }
      @case ('pair') {
        <div class="pairs" role="group" [attr.aria-label]="t('answers')">
          @for (pair of task().pairs; track $index) {
            <button
              type="button"
              class="pair"
              [disabled]="disabled()"
              [attr.aria-label]="pairText(pair)"
              (click)="answer($index)"
            >
              <span class="half first">{{ pair[0].strips }} {{ times() }} {{ pair[0].knots }}</span>
              <span>+</span>
              <span class="half second"
                >{{ pair[1].strips }} {{ times() }} {{ pair[1].knots }}</span
              >
            </button>
          }
        </div>
      }
      @case ('chunk') {
        <div class="chunks" role="group" [attr.aria-label]="t('answers')">
          @for (chunk of chunks(); track chunk) {
            <button
              type="button"
              class="chunk"
              [disabled]="disabled()"
              [attr.aria-label]="t('chunkLabel', { s: chunk })"
              (click)="answer(chunk)"
            >
              <strong>{{ chunk }}</strong
              ><span>{{ t('strips') }}</span>
            </button>
          }
        </div>
      }
      @default {
        <p class="line">
          <span>{{ line() }} =</span>
          <span class="typed" [class.empty]="!typed()" aria-hidden="true">{{
            typed() || '?'
          }}</span>
        </p>
        <ui-number-pad
          [value]="typed()"
          [disabled]="disabled()"
          [answerLabel]="t('yourAnswer')"
          [padLabel]="t('numberPad')"
          [deleteLabel]="t('delete')"
          [okLabel]="t('ok')"
          (digit)="type($event)"
          (erase)="erase()"
          (submit)="submit()"
        />
      }
    }
  `,
  styleUrl: './carpet-desk.css',
  host: { '[attr.data-ask]': 'ask()' },
})
export class CarpetDesk {
  private readonly i = inject(LocaleService);
  readonly task = input.required<Task>();
  readonly ask = input.required<Ask>();
  readonly answered = input<Answers>({});
  /** Where the fold is right now. */
  readonly hold = input(1);
  readonly times = input.required<string>();
  readonly disabled = input(false);
  /** Counts the slips: a wrong number is wiped from the pad. */
  readonly misses = input(0);
  readonly move = output<Move>();

  protected readonly atStart = computed(() => this.hold() <= foldLines(this.task())[0]!);
  protected readonly atEnd = computed(() => this.hold() >= foldLines(this.task()).at(-1)!);
  protected readonly chunks = computed(() => chunksFor(this.task()));
  protected readonly line = computed(() =>
    sumLine(this.task(), this.answered(), { times: this.times(), divide: this.i.t('divide') }),
  );
  protected readonly typed = linkedSignal(() => {
    this.task();
    this.ask();
    this.misses();
    return '';
  });

  protected t(key: CarpetMessageKey, values: Record<string, string | number> = {}) {
    return carpetText(this.i.locale(), key, values);
  }
  protected pairText([a, b]: Pair) {
    return this.t('pairLabel', { a: a.strips, b: a.knots, c: b.strips, d: b.knots });
  }
  protected answer(value: number) {
    this.move.emit({ do: 'answer', value });
  }

  // ---- The number pad; keys on a real keyboard come here too ----

  type(digit: number) {
    this.typed.update((typed) => `${typed}${digit}`.replace(/^0+/, '').slice(0, DIGITS));
  }
  erase() {
    this.typed.update((typed) => typed.slice(0, -1));
  }
  submit() {
    if (this.typed()) this.answer(Number(this.typed()));
  }
}
