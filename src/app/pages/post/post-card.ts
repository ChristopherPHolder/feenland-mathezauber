import { Component, computed, input } from '@angular/core';
import { type Basic, isClosing, POINTS, timesOf, type Token } from './post-village';

/** What a letter prints on its cards, where that is not the same everywhere. */
export interface CardFace {
  /** The compass letters of this language: north, east, south, west. */
  readonly letters: readonly string[];
  /** The three cards on the ready-made one. */
  readonly pack: readonly Basic[];
  /** How often the loop goes round, or "?". */
  readonly count: string;
}
export const PLAIN_FACE: CardFace = { letters: ['N', 'E', 'S', 'W'], pack: [], count: '3' };

/**
 * The picture on a card, in a box of 48 × 48: a straight arrow into the next field, a turn on
 * the spot (the arrow goes round, the field stays), a compass letter, and the loop. Shape and
 * colour both tell them apart. The ready-made card is three pictures wide.
 */
@Component({
  selector: 'app-post-card',
  template: `<svg [attr.viewBox]="box()" aria-hidden="true">
    @for (one of parts(); track $index) {
      <g [attr.transform]="'translate(' + $index * 46 + ' 0)'">
        @switch (one) {
          @case ('ahead') {
            <rect class="field" x="13" y="28" width="22" height="16" rx="3" />
            <path class="ahead" d="M24 4L37 18H29V38H19V18H11z" />
          }
          @case ('left') {
            <rect class="field" x="17" y="28" width="16" height="16" rx="3" />
            <path class="line left" d="M35 34Q39 13 21 13H17" />
            <path class="left" d="M4 13L19 3V23z" />
          }
          @case ('right') {
            <rect class="field" x="15" y="28" width="16" height="16" rx="3" />
            <path class="line right" d="M13 34Q9 13 27 13H31" />
            <path class="right" d="M44 13L29 3V23z" />
          }
          @case ('open') {
            <path class="line loop" d="M37 17A15 15 0 1 0 39 27" />
            <path class="loop" d="M43 9V22H30z" />
            <text x="24" y="32">{{ face().count }}</text>
          }
          @case ('point') {
            <circle class="compass" cx="24" cy="24" r="20" />
            <path class="tick" d="M24 5v4M24 39v4M5 24h4M39 24h4" />
            <text class="big" [class.north]="card() === 'north'" x="24" y="33">{{ letter() }}</text>
          }
          @case ('number') {
            <text class="big" x="24" y="33">{{ number() }}</text>
          }
          @default {
            <path class="gap" d="M17 18a7 7 0 1 1 10 6.5q-3 1.5-3 5v1.5M24 37v0.5" />
          }
        }
      </g>
    }
  </svg>`,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    path {
      stroke-linejoin: round;
      stroke-linecap: round;
      stroke-width: 2;
    }
    .field {
      fill: #ffffff99;
      stroke: #0000003d;
      stroke-width: 1.6;
      stroke-dasharray: 3 3;
    }
    .line.line {
      fill: none;
      stroke-width: 8;
    }
    .ahead {
      fill: #2f9e44;
      stroke: #17602a;
    }
    .left {
      fill: #2f7fd6;
      stroke: #2f7fd6;
    }
    .right {
      fill: #e2711d;
      stroke: #e2711d;
    }
    .loop {
      fill: #8147c9;
      stroke: #8147c9;
    }
    .line.loop {
      stroke-width: 6;
    }
    text {
      fill: #4c2585;
      font: 700 20px var(--font-sans);
      text-anchor: middle;
    }
    .big {
      fill: #26315c;
      font-size: 27px;
    }
    .big.north {
      fill: #b3192d;
    }
    .compass {
      fill: #ffffff;
      stroke: #26315c;
      stroke-width: 2.6;
    }
    .tick {
      stroke: #26315c;
    }
    .gap {
      fill: none;
      stroke: #7a6250;
      stroke-width: 4.5;
    }
  `,
})
export class PostCard {
  readonly card = input.required<Token | 'gap'>();
  readonly face = input<CardFace>(PLAIN_FACE);

  protected readonly parts = computed(() => {
    const card = this.card();
    if (card === 'pack') return this.face().pack;
    if (card !== 'gap' && isClosing(card)) return ['number'];
    return [(POINTS as readonly string[]).includes(card) ? 'point' : card];
  });
  protected readonly box = computed(() => `0 0 ${46 * this.parts().length + 2} 48`);
  protected readonly letter = computed(
    () => this.face().letters[(POINTS as readonly string[]).indexOf(this.card())] ?? '',
  );
  protected readonly number = computed(() => {
    const card = this.card();
    return card !== 'gap' && isClosing(card) ? `×${timesOf(card)}` : '';
  });
}
