import { Component, computed, ElementRef, inject, input, output, signal } from '@angular/core';
import { DragToZone, type DropPoint } from '../../shared/drag-to-zone';
import { type CardFace, PLAIN_FACE, PostCard } from './post-card';
import { inLoop } from './post-desk';
import { isClosing, timesOf, type Token } from './post-village';

/** What the strip needs to know about each of its places. */
interface Place {
  readonly index: number;
  readonly token: Token | 'gap';
  readonly name: string;
  readonly inside: boolean;
  /** The far end of the loop: how often it goes round, or nothing for any other card. */
  readonly end: string;
  readonly closes: boolean;
}

/**
 * The laid way: one card after the other, in the order they are flown. A card is a button that
 * marks the place the child works at; dragging it moves it or, let go outside, takes it out. The
 * card being flown is lit. It only shows the way: the game changes it.
 */
@Component({
  selector: 'app-post-strip',
  imports: [DragToZone, PostCard],
  template: `<ol class="strip" [attr.aria-label]="label()" [class.busy]="busy()">
    @for (place of places(); track $index) {
      <li
        [class.in-loop]="place.inside"
        [class.opens]="place.token === 'open'"
        [class.closes]="place.closes"
        [class.drop-before]="dropAt() === place.index"
        [class.drop-after]="dropAt() === tokens().length && $last"
      >
        <button
          type="button"
          class="tile"
          [attr.data-card]="place.token"
          [class.marked]="mark() === place.index"
          [class.lit]="lit() === place.index"
          [class.flown]="lit() !== null && lit()! > place.index"
          [attr.aria-label]="place.name"
          [attr.aria-pressed]="busy() || !edits() ? null : mark() === place.index"
          [attr.aria-current]="lit() === place.index ? 'step' : null"
          [disabled]="!edits()"
          [appDragToZone]="moves() && !busy() ? zone : undefined"
          dragMode="any"
          (hover)="over($event)"
          (dropped)="drop.emit({ from: place.index, to: landing($event) })"
          (click)="tap.emit(place.index)"
        >
          @if (place.end) {
            <span class="end" aria-hidden="true">{{ round() || place.end }}</span>
          } @else {
            <app-post-card [card]="place.token" [face]="face()" />
          }
        </button>
      </li>
    }
    @if (moves()) {
      <li class="next" [class.drop-before]="dropAt() === 0 && !tokens().length">
        <button
          type="button"
          class="tile end-place"
          [class.marked]="mark() === null && !busy()"
          [attr.aria-label]="endLabel()"
          [disabled]="busy() || full()"
          (click)="tap.emit(null)"
        ></button>
      </li>
      @if (hint() && !tokens().length) {
        <li class="hint">{{ hint() }}</li>
      }
    }
  </ol>`,
  styleUrl: './post-strip.css',
})
export class PostStrip {
  readonly tokens = input.required<readonly (Token | 'gap')[]>();
  /** The name of each place, already translated, in the order of the tokens. */
  readonly names = input.required<readonly string[]>();
  readonly label = input.required<string>();
  readonly face = input<CardFace>(PLAIN_FACE);
  readonly endLabel = input('');
  /** What the empty strip is for. */
  readonly hint = input('');
  readonly mark = input<number | null>(null);
  /** The card that is being flown. */
  readonly lit = input<number | null>(null);
  /** Which time round the loop, in words, while it is flown. */
  readonly round = input('');
  /** The cards can be marked. */
  readonly edits = input(true);
  /** Cards can be put in, moved and taken out. */
  readonly moves = input(false);
  readonly busy = input(false);
  readonly full = input(false);
  readonly tap = output<number | null>();
  /** A card was dragged into the gap before place `to`, or out of the strip (null). */
  readonly drop = output<{ readonly from: number; readonly to: number | null }>();

  /** The strip itself, which other cards may be dragged onto. */
  readonly zone = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly dropAt = signal<number | null>(null);

  protected readonly places = computed<Place[]>(() => {
    const tokens = this.tokens();
    // A loop that has no number yet ends at its gap.
    const loose = tokens.includes('open') && !tokens.some((one) => one !== 'gap' && isClosing(one));
    const route = tokens.map((one): Token => (one !== 'gap' ? one : loose ? 'close' : 'ahead'));
    return tokens.map((token, index) => {
      const closes = isClosing(route[index]!);
      return {
        index,
        token,
        name: this.names()[index] ?? '',
        inside: token === 'open' || closes || inLoop(route, index),
        closes,
        end: token !== 'gap' && isClosing(token) ? `×${timesOf(token)}` : '',
      };
    });
  });

  /** Shows where a dragged card would go in. */
  over(point: DropPoint | null) {
    this.dropAt.set(point && this.landing(point));
  }

  /** The gap nearest to a point: the number of cards before it, or null outside the strip. */
  landing({ x, y, inside }: DropPoint): number | null {
    if (!inside) return null;
    const boxes = [...this.zone.querySelectorAll('.tile:not(.end-place)')].map((tile) =>
      tile.getBoundingClientRect(),
    );
    const slack = 4;
    const at = boxes.findIndex(
      (box) => y < box.top - slack || (y <= box.bottom + slack && x < box.left + box.width / 2),
    );
    return at < 0 ? boxes.length : at;
  }
}
