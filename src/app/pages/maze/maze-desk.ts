import { Component, computed, inject, input, output } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { MazeBook, MazePiece } from './maze-art';
import { mazeText, type MazeMessageKey } from './maze-messages';

/** The loose piece on the desk, how often it has been turned, and the book that lies on it. */
export interface Loose {
  readonly open: number;
  readonly turn: number;
  readonly ways: string;
  readonly book: number | null;
  /** One end of the secret passage. */
  readonly hatch: boolean;
}

/** The desk: the loose piece, how many pushes so far, and the lamp. */
@Component({
  selector: 'app-maze-desk',
  imports: [MazeBook, MazePiece],
  template: `
    @if (loose(); as piece) {
      <button
        type="button"
        class="loose"
        [class.calls]="guide() === 'loose'"
        [disabled]="disabled() || walks()"
        [attr.aria-label]="
          t('looseLabel', { ways: piece.ways }) + (piece.hatch ? ' ' + t('hatchHere') : '')
        "
        (click)="turned.emit()"
      >
        <span class="tray">
          <app-maze-piece [open]="piece.open" [turn]="piece.turn" [hatch]="piece.hatch" />
          @if (piece.book; as book) {
            <app-maze-book class="on-it" [kind]="book" />
          }
        </span>
        <span class="turns" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.300-5.200M19 3v5h-5" /></svg>
          <span>{{ t('turn') }}</span>
        </span>
      </button>
    }
    @if (match()) {
      <button
        type="button"
        class="stay"
        [class.calls]="guide() === 'stay'"
        [disabled]="disabled() || !walks()"
        (click)="stay.emit()"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4.500 4.500L19 7" /></svg>
        <span>{{ t('stay') }}</span>
      </button>
    } @else {
      <p class="count" [class.over]="pushes() > goal()">
        <span class="sr-only">{{ long() }}</span>
        <span class="part" aria-hidden="true"
          ><small>{{ t('pushes') }}</small> <strong>{{ pushes() }}</strong></span
        >
        <span class="part goal" aria-hidden="true"
          ><small>{{ t('goal') }}</small> <strong>{{ goal() }}</strong></span
        >
      </p>
      <button
        type="button"
        class="restart"
        [disabled]="disabled() || (!pushes() && lamp() < 2)"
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
      class="lamp"
      [class.on]="lamp() > 0"
      [class.calls]="guide() === 'lamp'"
      [disabled]="disabled() || lamp() > (match() ? 0 : 1)"
      [attr.aria-label]="t('lampLong')"
      (click)="help.emit()"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8 15a6.500 6.500 0 1 1 8 0v2.500H8zM9.500 21h5" />
      </svg>
      <span>{{ t('lamp') }}</span>
    </button>
  `,
  styleUrl: './maze-desk.css',
  host: { '[class.has-loose]': '!!loose()', '[class.is-match]': 'match()' },
})
export class MazeDesk {
  private readonly i = inject(LocaleService);
  readonly loose = input<Loose | null>(null);
  readonly match = input(false);
  readonly pushes = input(0);
  readonly goal = input(0);
  /** How often the lamp has been asked for this book. */
  readonly lamp = input(0);
  /** The mole may walk now, or stay where it is. */
  readonly walks = input(false);
  readonly disabled = input(false);
  /** What hops to say "use me next". */
  readonly guide = input<string | null>(null);
  readonly turned = output<void>();
  readonly restart = output<void>();
  readonly stay = output<void>();
  readonly help = output<void>();

  protected readonly long = computed(() =>
    this.pushes() === 1
      ? this.t('pushesOne', { goal: this.goal() })
      : this.t(this.pushes() > this.goal() ? 'pushesOver' : 'pushesLong', {
          n: this.pushes(),
          goal: this.goal(),
        }),
  );
  protected t(key: MazeMessageKey, values: Record<string, string | number> = {}) {
    return mazeText(this.i.locale(), key, values);
  }
}
