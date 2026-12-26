import {
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { LocaleService } from '../../core/locale';
import { Bits } from '../../shared/bits/bits-art';
import { type GhostFace, guestBits, guestName } from './hotel-guests';
import { hotelText } from './hotel-messages';
import type { Letter } from './hotel-wishes';
import { sentenceOf } from './hotel-words';

/** The writing is as big as the paper allows, between these (pixels). */
const BIGGEST = 30;
const SMALLEST = 12;

/**
 * The letter of a guest: its picture with what is going on at the moment, and then the lines. After
 * the bell every line gets its tick or its question mark. With help the words that matter are
 * underlined.
 */
@Component({
  selector: 'app-hotel-letter',
  imports: [Bits],
  template: `
    <div class="head">
      <svg class="who" viewBox="-2.5 -4.9 5 5" aria-hidden="true">
        <g [appBits]="picture()"></g>
      </svg>
      <p
        class="says"
        [class.long]="says().length > 48"
        [attr.role]="quiet() ? null : 'status'"
        [attr.aria-live]="quiet() ? null : 'polite'"
      >
        {{ says() }}
      </p>
    </div>
    <div #paper class="paper" [attr.tabindex]="scrolls() ? 0 : null">
      <ol #text class="lines" [style.font-size.px]="size()" [class.helped]="helped()">
        @for (line of lines(); track $index) {
          <li [class.right]="line.mark === true" [class.wrong]="line.mark === false">
            <span class="mark">
              <svg viewBox="0 0 32 32" aria-hidden="true">
                @if (line.mark === true) {
                  <path class="tick" d="M7 17l6 7L26 8" />
                } @else if (line.mark === false) {
                  <path
                    class="ask"
                    d="M11 12a5.500 5.500 0 1 1 7.500 5c-2 .8-2.500 2-2.500 4M16 26v.1"
                  />
                } @else {
                  <circle cx="16" cy="16" r="3" />
                }
              </svg>
            </span>
            <span>
              @for (word of line.words; track $index) {
                <span class="word" [class.key]="word.key" [textContent]="word.text"></span>
              }
            </span>
            @if (line.mark !== null) {
              <span class="sr-only">({{ t(line.mark ? 'lineRight' : 'lineWrong') }})</span>
            }
          </li>
        }
      </ol>
    </div>
  `,
  styleUrl: './hotel-letter.css',
})
export class HotelLetter {
  private readonly i = inject(LocaleService);
  readonly letter = input.required<Letter>();
  /** What the guest has found out about every line. */
  readonly marks = input<readonly (boolean | null)[]>([]);
  readonly helped = input(false);
  readonly face = input<GhostFace>('calm');
  /** What is said at the top; by itself: who has written. */
  readonly note = input<string | null>(null);
  /** In the film nothing is read out. */
  readonly quiet = input(false, { transform: booleanAttribute });

  protected readonly picture = computed(() => guestBits(this.letter().guest, this.face()));
  protected readonly says = computed(
    () => this.note() ?? this.t('writes', { name: guestName(this.letter().guest) }),
  );
  protected readonly lines = computed(() =>
    this.letter().lines.map((say, n) => ({
      words: sentenceOf(this.i.locale(), say),
      mark: this.marks()[n] ?? null,
    })),
  );

  // ---- As big as the paper allows -----------------------------------------------------------------

  private readonly paper = viewChild.required<ElementRef<HTMLElement>>('paper');
  private readonly text = viewChild.required<ElementRef<HTMLElement>>('text');
  protected readonly size = signal(20);
  private readonly room = signal('');
  /** On the tiniest screens a long letter has to be pushed up. */
  protected readonly scrolls = signal(false);

  constructor() {
    effect((onCleanup) => {
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(([entry]) => {
        const { width, height } = entry!.contentRect;
        this.room.set(`${Math.round(width)} ${Math.round(height)}`);
      });
      observer.observe(this.paper().nativeElement);
      onCleanup(() => observer.disconnect());
    });
    afterRenderEffect({
      mixedReadWrite: () => {
        this.lines();
        this.helped();
        this.room();
        const paper = this.paper().nativeElement;
        const text = this.text().nativeElement;
        if (!paper.clientHeight) return;
        let [low, high] = [SMALLEST, BIGGEST];
        while (high - low > 0.5) {
          const middle = (low + high) / 2;
          text.style.fontSize = `${middle}px`;
          if (text.scrollHeight <= paper.clientHeight && text.scrollWidth <= paper.clientWidth)
            low = middle; // prettier-ignore
          else high = middle;
        }
        text.style.fontSize = `${low}px`;
        this.size.set(low);
        this.scrolls.set(text.scrollHeight > paper.clientHeight);
      },
    });
  }

  protected t(key: Parameters<typeof hotelText>[1], values: Readonly<Record<string, string>> = {}) {
    return hotelText(this.i.locale(), key, values);
  }
}
