import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { NumberPad } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { DivePicture } from './dive-creature';
import type { CreatureId } from './dive-creatures';
import type { TaskKind, Unit } from './dive-levels';
import { diveText, type DiveMessageKey } from './dive-messages';
import { splitParts, type Part, type Task, type Work } from './dive-tasks';

/** What the child does at the desk. */
export type Move =
  | { readonly do: 'answer'; readonly value: number }
  /** Stops the boat where it is. */
  | { readonly do: 'stop' }
  /** Moves the boat by so many marks, down or up. */
  | { readonly do: 'steer'; readonly by: number }
  /** One stroke of a pump, in metres; upwards it is less than nothing. */
  | { readonly do: 'pump'; readonly by: number };

/** Longest number a child types here: 9,999 m. */
const DIGITS = 4;
const UNIT_KEYS: Readonly<Record<Unit, DiveMessageKey>> = {
  1000: 'unit1000',
  100: 'unit100',
  10: 'unit10',
  1: 'unit1',
};

const DESKS = {
  read: 'type',
  map: 'type',
  way: 'type',
  steer: 'steer',
  guess: 'steer',
  pumps: 'pumps',
  near: 'near',
  order: 'order',
  visit: 'order',
} as const satisfies Record<TaskKind, string>;

/** The buttons of a dive: the pad, the rudder, the pumps, the stations and the animals. */
@Component({
  selector: 'app-dive-desk',
  imports: [DivePicture, NumberPad],
  template: `
    @switch (kind()) {
      @case ('steer') {
        <div class="rudder">
          <button
            type="button"
            class="nudge"
            [disabled]="disabled() || work().hold <= task().rope.from"
            [attr.aria-label]="t('steerUp')"
            (click)="move.emit({ do: 'steer', by: -1 })"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15l7-7 7 7" /></svg>
          </button>
          <button
            type="button"
            class="stop"
            [disabled]="disabled()"
            (click)="move.emit({ do: 'stop' })"
          >
            {{ t('stopHere') }}
          </button>
          <button
            type="button"
            class="nudge"
            [disabled]="disabled() || work().hold >= task().rope.to"
            [attr.aria-label]="t('steerDown')"
            (click)="move.emit({ do: 'steer', by: 1 })"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg>
          </button>
        </div>
      }
      @case ('pumps') {
        <div class="pumps" [style.--n]="units().length">
          @for (row of rows; track row.sign) {
            <div class="pump-row" role="group" [attr.aria-label]="t(row.label)">
              @for (unit of units(); track unit) {
                <button
                  type="button"
                  class="pump"
                  [attr.data-unit]="unit"
                  [class.up]="row.sign < 0"
                  [disabled]="disabled() || !fits(unit * row.sign)"
                  [attr.aria-label]="t(row.action, { n: write()(unit) })"
                  (click)="move.emit({ do: 'pump', by: unit * row.sign })"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="row.arrow" /></svg>
                  {{ write()(unit) }}
                </button>
              }
            </div>
          }
          <p class="air">
            <span class="sr-only">{{
              air() === 1 ? t('airLast') : t('airLeft', { n: air() })
            }}</span>
            @for (stroke of strokes(); track stroke) {
              <span class="puff" [class.spent]="stroke > air()" aria-hidden="true"></span>
            }
          </p>
        </div>
      }
      @case ('near') {
        <div class="stations" role="group" [attr.aria-label]="t('answers')">
          @for (station of task().stations; track station) {
            <button type="button" class="station" [disabled]="disabled()" (click)="answer(station)">
              {{ write()(station) }} m
            </button>
          }
        </div>
      }
      @case ('order') {
        <div class="animals" role="group" [attr.aria-label]="t('answers')">
          @for (depth of task().depths; track $index) {
            <button
              type="button"
              class="animal"
              [disabled]="disabled() || work().placed.includes($index)"
              (click)="answer($index)"
            >
              <app-dive-picture [creature]="crew()[$index]!" />
              <span>{{ write()(depth) }} m</span>
            </button>
          }
        </div>
      }
      @default {
        @if (parts(); as parts) {
          <ul class="chart">
            @for (part of parts; track $index) {
              <li [attr.data-unit]="part.unit">{{ partText(part) }}</li>
            }
          </ul>
        }
        <p class="line" aria-hidden="true">
          <span class="typed" [class.empty]="!typed()">{{
            typed() ? write()(+typed()) : '?'
          }}</span>
          <span>m</span>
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
  styleUrl: './dive-desk.css',
  host: { '[attr.data-kind]': 'kind()' },
})
export class DiveDesk {
  private readonly i = inject(LocaleService);
  readonly task = input.required<Task>();
  readonly work = input.required<Work>();
  /** Who the animals to bring into order are. */
  readonly crew = input<readonly CreatureId[]>([]);
  readonly disabled = input(false);
  /** Counts the slips: a wrong number is wiped from the pad. */
  readonly misses = input(0);
  readonly move = output<Move>();

  /**
   * A rough guess is steered like any other depth, a chart and a way are typed like a reading, and
   * guests are tapped like the animals of an order.
   */
  protected readonly kind = computed(() => DESKS[this.task().kind]);
  /** After a slip a piece of more than nine is taken apart. */
  protected readonly parts = computed(() => {
    const { parts } = this.task();
    return parts && this.work().middle ? splitParts(parts) : parts;
  });
  protected readonly write = computed(() => {
    this.i.locale();
    return (n: number) => this.i.format(n);
  });

  protected readonly rows = [
    { sign: 1, label: 'pumpDownRow', action: 'pumpDown', arrow: 'M12 4v14M5 12l7 7 7-7' },
    { sign: -1, label: 'pumpUpRow', action: 'pumpUp', arrow: 'M12 20V6M5 12l7-7 7 7' },
  ] as const;
  protected readonly units = computed(() => this.task().units ?? []);
  protected readonly air = computed(() => (this.task().air ?? 0) - this.work().strokes);
  protected readonly strokes = computed(() =>
    Array.from({ length: this.task().air ?? 0 }, (_, n) => n + 1),
  );
  protected fits(by: number) {
    const to = this.work().hold + by;
    return to >= 0 && to <= this.task().sea;
  }

  protected readonly typed = linkedSignal(() => {
    this.task();
    this.misses();
    return '';
  });

  protected t(key: DiveMessageKey, values: Record<string, string | number> = {}) {
    return diveText(this.i.locale(), key, values);
  }
  protected partText({ unit, n }: Part) {
    return this.t(UNIT_KEYS[unit], { n });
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
