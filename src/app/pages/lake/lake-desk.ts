import { Component, computed, input, output } from '@angular/core';
import type { LocaleService } from '../../core/locale';
import { bigFirst, type Side } from './lake-board';
import type { LakeSign } from './lake-levels';

/** The sign as the child's school writes it. */
export function signText(i: LocaleService, sign: LakeSign): string {
  if (sign === '×') return i.t('timesSign');
  return sign === '÷' ? i.t('divide') : sign;
}

/** One number of the sum, in the colour of the side whose firefly sits on it. */
interface Part {
  readonly side: Side;
  readonly value: number | null;
}

/**
 * The jetty in front of the child: the sum the two fireflies make, and the numbers the firefly
 * whose turn it is can fly to. The same desk serves both sides, one after the other, in their
 * colours; the game and its film share it.
 */
@Component({
  selector: 'app-lake-desk',
  template: `
    <p class="sum" [attr.aria-label]="spoken()" role="img">
      @for (part of parts(); track part.side) {
        @if ($last) {
          <span class="sign">{{ signText() }}</span>
        }
        <span class="part" [attr.data-side]="part.side" [class.is-open]="part.value === null">{{
          part.value ?? ''
        }}</span>
      }
      <span class="sign">=</span>
      <span class="made" [class.is-known]="value() !== null">{{ value() ?? '?' }}</span>
    </p>
    <div class="stones" role="group" [attr.aria-label]="label()" [style.--n]="stones().length">
      @for (stone of stones(); track stone) {
        <button
          type="button"
          class="stone"
          [class.is-here]="stone === picked()"
          [class.was-here]="picked() === null && stone === from()"
          [attr.aria-pressed]="stone === picked()"
          [attr.aria-disabled]="locked() ? 'true' : null"
          [attr.aria-label]="flyLabel()(stone)"
          [attr.tabindex]="still() ? -1 : null"
          (click)="press(stone)"
        >
          @if (stone === picked() || (picked() === null && stone === from())) {
            <svg class="fly" viewBox="0 0 30 26" aria-hidden="true">
              <ellipse class="wing" cx="9" cy="9" rx="7.5" ry="4.6" transform="rotate(28 9 9)" />
              <ellipse class="wing" cx="21" cy="9" rx="7.5" ry="4.6" transform="rotate(-28 21 9)" />
              <ellipse class="tail" cx="15" cy="18" rx="6.4" ry="7" />
              <circle class="head" cx="15" cy="10" r="4.6" />
              <circle class="eye" cx="13.2" cy="9.8" r="0.9" />
              <circle class="eye" cx="16.8" cy="9.8" r="0.9" />
            </svg>
          }
          {{ stone }}
        </button>
      }
    </div>
  `,
  styleUrl: './lake-desk.css',
  host: { '[attr.data-turn]': 'side()' },
})
export class LakeDesk {
  readonly sign = input.required<LakeSign>();
  /** The sign as the child's school writes it. */
  readonly signText = input.required<string>();
  /** Whose turn it is. */
  readonly side = input.required<Side>();
  readonly stones = input.required<readonly number[]>();
  /** The number this turn's firefly has flown to, and where it sat before. */
  readonly picked = input<number | null>(null);
  readonly from = input<number | null>(null);
  /** Where the other firefly sits. */
  readonly waiting = input<number | null>(null);
  /** What the two make, once it has been found. */
  readonly value = input<number | null>(null);
  readonly locked = input(false);
  /** A picture of the desk only: nothing to tab to. */
  readonly still = input(false);
  readonly label = input('');
  readonly flyLabel = input<(stone: number) => string>((stone) => String(stone));
  readonly fly = output<number>();

  protected readonly parts = computed<readonly Part[]>(() => {
    const own: Part = { side: this.side(), value: this.picked() };
    const rest: Part = { side: this.side() === 0 ? 1 : 0, value: this.waiting() };
    // Before the flight too, when none of the numbers to fly to is the bigger one.
    const most = own.value ?? Math.max(...this.stones());
    const turned = bigFirst(this.sign()) && rest.value !== null && rest.value > most;
    return turned ? [rest, own] : [own, rest];
  });
  /** The sum for a screen reader, what is still missing read as a pause. */
  protected readonly spoken = computed(() => {
    const [a, b] = this.parts();
    return `${a!.value ?? '…'} ${this.signText()} ${b!.value ?? '…'} = ${this.value() ?? '…'}`;
  });

  protected press(stone: number) {
    if (!this.locked()) this.fly.emit(stone);
  }
}
