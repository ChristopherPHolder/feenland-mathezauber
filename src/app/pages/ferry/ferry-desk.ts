import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { NumberPad } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { FerryIcon } from './ferry-icon';
import { ferryText, type FerryMessageKey } from './ferry-messages';
import { FerryPenguin } from './ferry-penguin';
import type { Ask, Task } from './ferry-tasks';

/** What the child does at the desk. */
export type Move =
  | { readonly do: 'answer'; readonly value: number }
  /** Sends the ferry at this place of the quay. */
  | { readonly do: 'send'; readonly berth: number }
  | { readonly do: 'back' };

const COUNTS = Array.from({ length: 10 }, (_, n) => n + 1);
const RESTS = Array.from({ length: 10 }, (_, n) => n);

/**
 * The buttons of a turn. Numbers are one tap; ferries are sent by tapping them; only the size of a
 * whole crowd is typed.
 */
@Component({
  selector: 'app-ferry-desk',
  imports: [FerryIcon, FerryPenguin, NumberPad],
  template: `
    @switch (ask()) {
      @case ('call') {
        <div class="two">
          <button type="button" class="big call" [disabled]="disabled()" (click)="send(0)">
            <app-ferry-icon [seats]="boats()[0]" />
            <span>{{ t('board') }}</span>
          </button>
          <button
            type="button"
            class="big stay"
            [disabled]="disabled()"
            (click)="answer(sent().length)"
          >
            <svg viewBox="-60 -112 120 118" aria-hidden="true">
              <g transform="translate(-28 0)"><g appFerryPenguin scarf="#f2a93b" /></g>
              <g transform="translate(26 2)"><g appFerryPenguin scarf="#3fae8a" /></g>
            </svg>
            <span>{{ t('othersWait') }}</span>
          </button>
        </div>
      }
      @case ('ferry') {
        <div class="row" role="group" [attr.aria-label]="t('answers')">
          @for (seats of boats(); track seats) {
            <button
              type="button"
              class="boat"
              [disabled]="disabled()"
              [attr.aria-label]="t('pickFerry', { n: seats })"
              (click)="answer(seats)"
            >
              <app-ferry-icon [seats]="seats" />
            </button>
          }
        </div>
      }
      @case ('send') {
        <div class="row" role="group" [attr.aria-label]="t('answers')">
          @for (seats of boats(); track seats) {
            <button
              type="button"
              class="boat"
              [disabled]="disabled()"
              [attr.aria-label]="t('sendFerry', { n: seats })"
              (click)="send($index)"
            >
              <app-ferry-icon [seats]="seats" />
            </button>
          }
          <button
            type="button"
            class="boat back"
            [disabled]="disabled() || !sent().length"
            (click)="move.emit({ do: 'back' })"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 6L4 11l5 5M4 11h10a5.5 5.5 0 0 1 0 11h-3" />
            </svg>
            <span>{{ t('back') }}</span>
          </button>
        </div>
      }
      @case ('count') {
        <p class="typed" [class.empty]="!typed()" aria-hidden="true">{{ typed() || '?' }}</p>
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
      @default {
        <div class="numbers" role="group" [attr.aria-label]="t('answers')">
          @for (number of numbers(); track number) {
            <button type="button" class="number" [disabled]="disabled()" (click)="answer(number)">
              {{ number }}
            </button>
          }
        </div>
      }
    }
  `,
  styleUrl: './ferry-desk.css',
})
export class FerryDesk {
  private readonly i = inject(LocaleService);
  readonly task = input.required<Task>();
  readonly ask = input.required<Ask>();
  readonly sent = input<readonly number[]>([]);
  readonly disabled = input(false);
  /** Counts the slips: a wrong number is wiped from the pad. */
  readonly misses = input(0);
  readonly move = output<Move>();

  protected readonly boats = computed<readonly number[]>(() => {
    const task = this.task();
    return 'boats' in task ? task.boats : 'seats' in task ? [task.seats] : [];
  });
  protected readonly numbers = computed(() => (this.ask() === 'wait' ? RESTS : COUNTS));
  protected readonly typed = linkedSignal(() => {
    this.task();
    this.misses();
    return '';
  });

  protected t(key: FerryMessageKey, values: Record<string, string | number> = {}) {
    return ferryText(this.i.locale(), key, values);
  }
  protected answer(value: number) {
    this.move.emit({ do: 'answer', value });
  }
  protected send(berth: number) {
    this.move.emit({ do: 'send', berth });
  }

  // ---- The number pad; keys on a real keyboard come here too ----

  type(digit: number) {
    this.typed.update((typed) => `${typed}${digit}`.replace(/^0+/, '').slice(0, 2));
  }
  erase() {
    this.typed.update((typed) => typed.slice(0, -1));
  }
  submit() {
    if (this.typed()) this.answer(Number(this.typed()));
  }
}
