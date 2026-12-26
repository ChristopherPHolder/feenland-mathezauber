import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { NumberPad } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { TurtleTile } from './turtle-art';
import type { Ask } from './turtle-game';
import type { Tile, Turn } from './turtle-land';
import { turtleText, type TurtleMessageKey } from './turtle-messages';
import { fieldName } from './turtle-words';

/** A finger that carries a tile, on the page. */
export interface Drag {
  readonly x: number;
  readonly y: number;
}
/** The longest number of a harvest: a shell of 36 fields with many houses. */
const DIGITS = 3;
/** A finger that moves less than this has only tapped. */
const STEADY = 9;

/** The buttons under the shell: the three tiles, turning and laying; at the end the number pad. */
@Component({
  selector: 'app-turtle-desk',
  imports: [NumberPad, TurtleTile],
  template: `
    @if (ask(); as ask) {
      <p class="line" aria-hidden="true">
        @if (ask.kind === 'total') {
          <span>{{ ask.parts.join(' + ') }}</span>
        } @else {
          <span class="factor" [class.hidden]="!factors()"
            >{{ factors() ? ask.region.fields.length : '?' }}
            <small>{{
              t(factors() && ask.region.fields.length === 1 ? 'factorField' : 'factorFields')
            }}</small>
          </span>
          <span>{{ times() }}</span>
          <span class="factor" [class.hidden]="!factors()"
            >{{ factors() ? ask.region.houses : '?' }}
            <small>{{
              t(factors() && ask.region.houses === 1 ? 'factorHouse' : 'factorHouses')
            }}</small>
          </span>
        }
        <span>=</span>
        <span class="typed" [class.empty]="!typed()">{{ typed() || '?' }}</span>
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
    } @else {
      <div class="offer" role="group" [attr.aria-label]="t('tiles')">
        @for (tile of offer(); track tile.id) {
          <button
            type="button"
            class="tile"
            [class.picked]="picked() === $index"
            [class.reached]="reached() === $index"
            [attr.aria-pressed]="picked() === $index"
            [attr.aria-label]="tileName(tile)"
            [disabled]="disabled()"
            (click)="pick.emit($index)"
            (pointerdown)="grab($event, $index)"
            (pointermove)="move($event)"
            (pointerup)="release()"
            (pointercancel)="release()"
          >
            <app-turtle-tile [tile]="tile" />
          </button>
        }
      </div>
      <div class="row">
        <button
          type="button"
          class="turn"
          [disabled]="disabled() || picked() === null"
          [attr.aria-label]="t('turn')"
          (click)="turn.emit()"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19 12a7 7 0 1 1-2.300-5.200M19 3v5h-5" />
          </svg>
        </button>
        <button
          type="button"
          class="lay"
          [disabled]="disabled() || picked() === null"
          (click)="lay.emit()"
        >
          {{ t('lay') }}
        </button>
      </div>
    }
  `,
  styleUrl: './turtle-desk.css',
  host: { '[attr.data-kind]': "ask() ? 'pad' : 'tiles'", '[attr.data-next]': 'guide()' },
})
export class TurtleDesk {
  private readonly i = inject(LocaleService);
  readonly offer = input.required<readonly Tile[]>();
  readonly picked = input<number | null>(null);
  /** The tile the neighbour reaches for. */
  readonly reached = input<number | null>(null);
  readonly held = input<Turn>(0);
  readonly ask = input<Ask | null>(null);
  /** Writes out how many fields and houses there are. */
  readonly factors = input(false);
  readonly disabled = input(false);
  /** Counts the slips: a wrong number is wiped from the pad. */
  readonly misses = input(0);
  /** What hops to say "use me next": the whole row, never one tile, or the button. */
  readonly guide = input<string | null>(null);
  readonly pick = output<number>();
  readonly turn = output<void>();
  readonly lay = output<void>();
  readonly answer = output<number>();
  /** The tile is carried over the shell. */
  readonly carry = output<Drag>();

  protected readonly times = computed(() => (this.i.locale() === 'de' ? '·' : '×'));
  protected readonly typed = linkedSignal(() => {
    this.ask();
    this.misses();
    return '';
  });

  protected t(key: TurtleMessageKey, values: Record<string, string | number> = {}) {
    return turtleText(this.i.locale(), key, values);
  }
  protected tileName({ halves }: Tile) {
    const [a, b] = halves.map((half) => fieldName(this.i.locale(), half));
    return this.t('tile', { a: a!, b: b! });
  }

  // ---- Carrying a tile from the row to the shell --------------------------------------------------

  private from: (Drag & { index: number; carried: boolean }) | null = null;
  protected grab(event: PointerEvent, index: number) {
    if (this.disabled() || event.button > 0) return;
    this.from = { x: event.clientX, y: event.clientY, index, carried: false };
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
  }
  protected move(event: PointerEvent) {
    const from = this.from;
    if (!from) return;
    if (!from.carried) {
      if (Math.hypot(event.clientX - from.x, event.clientY - from.y) < STEADY) return;
      from.carried = true;
      this.pick.emit(from.index);
    }
    this.carry.emit({ x: event.clientX, y: event.clientY });
  }
  protected release() {
    this.from = null;
  }

  // ---- The number pad; keys on a real keyboard come here too ----

  type(digit: number) {
    this.typed.update((typed) => `${typed}${digit}`.replace(/^0+/, '').slice(0, DIGITS));
  }
  erase() {
    this.typed.update((typed) => typed.slice(0, -1));
  }
  submit() {
    if (this.typed()) this.answer.emit(Number(this.typed()));
  }
}
