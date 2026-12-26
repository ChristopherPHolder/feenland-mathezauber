import { Component, inject, input, output } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { FarmBeast, FarmGood } from './farm-art';
import { farmText, type FarmMessageKey } from './farm-messages';
import type { Beast, Good, Ware } from './farm-rules';

/** A number of one good. */
export interface Part {
  readonly good: Good;
  readonly count: number;
}
/** Something at the stall as the desk shows it; without it, the place is empty until tomorrow. */
export interface StallCard {
  readonly slot: number;
  readonly ware: Ware | null;
  readonly price: readonly Part[];
  /** This animal is given back for it. */
  readonly swaps: Beast | null;
  readonly gives: Part | null;
  /** After these nights it is this animal. */
  readonly grows: { readonly nights: readonly number[]; readonly into: Beast } | null;
  /** So many more animals have room then. */
  readonly room: number;
  /** There is enough to pay for it, and room in the yard. */
  readonly can: boolean;
  readonly label: string;
}

/** The desk: the animals at the stall, how many nights so far, the lamp, and "good night". */
@Component({
  selector: 'app-farm-desk',
  imports: [FarmBeast, FarmGood],
  template: `
    <div
      class="stall"
      role="group"
      [attr.aria-label]="t('stall')"
      [class.many]="cards().length > 2"
      [style.--cards]="cards().length"
    >
      @for (card of cards(); track card.slot) {
        @if (card.ware; as ware) {
          <button
            type="button"
            class="card"
            [attr.data-slot]="card.slot"
            [class.can]="card.can"
            [class.calls]="guide() === 'stall' && card.can"
            [disabled]="disabled()"
            (click)="buys.emit(card.slot)"
          >
            <span class="sr-only">{{ card.label }}</span>
            <app-farm-beast [kind]="ware" />
            <span class="facts" aria-hidden="true">
              <span class="price">
                @if (card.swaps; as swaps) {
                  <app-farm-beast class="mini" [kind]="swaps" /><span class="plus">+</span>
                }
                @for (part of card.price; track part.good) {
                  <strong>{{ part.count }}</strong
                  ><app-farm-good [kind]="part.good" />
                }
              </span>
              @if (card.grows; as grows) {
                <span class="gives">
                  @for (night of grows.nights; track night) {
                    <svg viewBox="0 0 24 24"><path d="M15 3a9 9 0 1 0 6 13A8 8 0 0 1 15 3z" /></svg>
                  }
                  <span class="plus">→</span><app-farm-beast class="mini" [kind]="grows.into" />
                </span>
              } @else if (card.room) {
                <span class="gives room">+{{ card.room }}<app-farm-good kind="place" /></span>
              } @else if (card.gives; as gives) {
                <span class="gives">
                  <svg viewBox="0 0 24 24"><path d="M15 3a9 9 0 1 0 6 13A8 8 0 0 1 15 3z" /></svg>
                  +{{ gives.count }}<app-farm-good [kind]="gives.good" />
                </span>
              }
            </span>
          </button>
        } @else {
          <span class="card sold">
            <svg class="moon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 3a9 9 0 1 0 6 13A8 8 0 0 1 15 3z" />
            </svg>
            <span class="sr-only">{{ card.label }}</span>
          </span>
        }
      }
    </div>
    @if (!match()) {
      <p class="count" [class.over]="nights() > goal()">
        <span class="sr-only">{{ nightsText() }}</span>
        <span class="part" aria-hidden="true"
          ><small>{{ t('nights') }}</small> <strong>{{ nights() }}</strong></span
        >
        <span class="part goal" aria-hidden="true"
          ><small>{{ t('goal') }}</small> <strong>{{ goal() }}</strong></span
        >
        <span class="short" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M15 3a9 9 0 1 0 6 13A8 8 0 0 1 15 3z" /></svg>
          {{ nights() }}/{{ goal() }}
        </span>
      </p>
      <button
        type="button"
        class="tool restart"
        [class.calls]="guide() === 'restart'"
        [disabled]="disabled() || !changed()"
        (click)="restart.emit()"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 5L4 10l5 5M4 10h10a5.500 5.500 0 0 1 0 11h-4" />
        </svg>
        <span>{{ t('restart') }}</span>
      </button>
    }
    <button
      type="button"
      class="tool lamp"
      [class.on]="lamp()"
      [class.calls]="guide() === 'lamp'"
      [disabled]="disabled()"
      [attr.aria-label]="t('lampLong')"
      (click)="help.emit()"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8 15a6.500 6.500 0 1 1 8 0v2.500H8zM9.500 21h5" />
      </svg>
      <span>{{ t('lamp') }}</span>
    </button>
    <button
      type="button"
      class="tool night"
      [class.calls]="guide() === 'night'"
      [disabled]="disabled()"
      (click)="sleeps.emit()"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M15 3a9 9 0 1 0 6 13A8 8 0 0 1 15 3z" />
      </svg>
      <span>{{ t('goodNight') }}</span>
    </button>
  `,
  styleUrl: './farm-desk.css',
  host: { '[class.is-match]': 'match()' },
})
export class FarmDesk {
  private readonly i = inject(LocaleService);
  readonly cards = input.required<readonly StallCard[]>();
  readonly match = input(false);
  readonly nights = input(0);
  readonly goal = input(0);
  readonly nightsText = input('');
  /** Something has happened since the truck came: there is a way back. */
  readonly changed = input(false);
  /** The table of the next mornings is open. */
  readonly lamp = input(false);
  readonly disabled = input(false);
  /** What hops to say "use me next". */
  readonly guide = input<string | null>(null);
  readonly buys = output<number>();
  readonly restart = output<void>();
  readonly help = output<void>();
  readonly sleeps = output<void>();

  protected t(key: FarmMessageKey) {
    return farmText(this.i.locale(), key);
  }
}
