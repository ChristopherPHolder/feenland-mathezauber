import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { SpriteId } from './duel';
import { SpriteFace } from '../../shared/sprite-face';

/** One sprite's page in the book. */
export interface BookPage {
  readonly stage: number;
  /** Its number in the book. */
  readonly place: number;
  readonly sprite: SpriteId;
  readonly route: readonly string[];
  /** Best stars against it; 0 until it is beaten. */
  readonly stars: number;
  /** Best stars in a rematch; 0 until one is won. */
  readonly rematch: number;
  /** Everything the card shows, in words. */
  readonly label: string;
}

/**
 * The sprite book: all twenty sprites, each a link to its duel, in one line where there is
 * room and in two lines of ten otherwise. A sprite not beaten
 * yet is a shadow with its number; a beaten one shows in colour with its best stars, three
 * stars give it a crown, and a won rematch adds a lightning medal.
 */
@Component({
  selector: 'app-duel-book',
  imports: [RouterLink, SpriteFace],
  template: `
    <nav class="book" [attr.aria-label]="label()">
      <ul>
        @for (page of pages(); track page.stage) {
          <li>
            <a
              class="card"
              [class.is-beaten]="page.stars > 0"
              [routerLink]="page.route"
              [attr.aria-current]="page.stage === current() ? 'page' : null"
              [attr.aria-label]="page.label"
            >
              <span class="face">
                @if (pictures()[page.sprite]; as src) {
                  <img [src]="src" width="160" height="160" alt="" />
                } @else {
                  <app-sprite-face [sprite]="page.sprite" />
                }
                <span class="number" aria-hidden="true">{{ page.place }}</span>
                @if (page.stars === 3) {
                  <svg class="crown" viewBox="0 0 32 20" aria-hidden="true">
                    <path d="M2 18 4 4l7 7 5-10 5 10 7-7 2 14z" />
                  </svg>
                }
                @if (page.rematch > 0) {
                  <svg class="medal" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="11" />
                    <path d="M13 4 7 13h5l-1 7 6-9h-5z" />
                  </svg>
                }
              </span>
              <span class="stars" aria-hidden="true">
                @for (slot of slots; track slot) {
                  <svg viewBox="0 0 24 24" [class.is-on]="slot <= page.stars">
                    <path d="m12 2 3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21l1.5-7L2 9.3l7-.8z" />
                  </svg>
                }
              </span>
            </a>
          </li>
        }
      </ul>
    </nav>
  `,
  styles: `
    /* No white band behind the row, and the current sprite in the app pink, like the level row
       of every other game (#555); the portraits stay, so this row is the duels' own. */
    .book {
      display: block;
      margin: 0 auto 14px;
      padding: 4px 0 0;
      background: none;
      box-shadow: none;
    }
    ul {
      display: grid;
      grid-template-columns: repeat(10, minmax(0, 54px));
      justify-content: center;
      gap: 12px 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      min-width: 0;
    }
    @media (min-width: 800px) {
      ul {
        grid-template-columns: repeat(20, minmax(0, 46px));
        gap: 6px;
      }
    }
    /* A card is only its round face: the number, a crown, a medal and the stars sit on it. */
    .card {
      position: relative;
      display: block;
      min-width: 0;
      min-height: 0;
      padding: 0;
      border-radius: 50%;
      color: var(--ink);
      text-decoration: none;
    }
    /* A phone's faces are small: the finger gets 44px, through the gap between them. */
    .card::after {
      content: '';
      position: absolute;
      inset: -4px -3px;
    }
    .card:hover {
      background: none;
    }
    .card:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 3px;
    }
    .face {
      display: grid;
      place-items: center;
      width: 100%;
      aspect-ratio: 1;
      border-radius: 50%;
      background: radial-gradient(circle at 50% 40%, #fffefc, #f4e6f8);
      box-shadow: inset 0 0 0 2px #e7d4ee;
    }
    .card:hover .face {
      background: radial-gradient(circle at 50% 40%, #fffefc, #ffe3cf);
    }
    .card[aria-current='page'] .face {
      box-shadow:
        inset 0 0 0 2px #e7d4ee,
        0 0 0 3px var(--pink);
    }
    .face img,
    .face app-sprite-face {
      width: 90%;
      height: 90%;
    }
    /* Not beaten yet: a shadow to find out about. */
    .card:not(.is-beaten) img,
    .card:not(.is-beaten) app-sprite-face {
      filter: brightness(0) opacity(0.22);
    }
    .number {
      position: absolute;
      left: -4px;
      top: -4px;
      display: grid;
      place-items: center;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: var(--paper);
      box-shadow: inset 0 0 0 2px var(--pink-deep);
      font-size: 13px;
      font-weight: 600;
    }
    .card[aria-current='page'] .number {
      background: var(--pink);
      color: var(--paper);
    }
    .crown {
      position: absolute;
      top: -10px;
      left: 50%;
      width: 46%;
      translate: -50% 0;
      fill: var(--gold);
      stroke: var(--amber-ink);
      stroke-width: 1.6;
      stroke-linejoin: round;
    }
    .medal {
      position: absolute;
      top: -4px;
      right: -4px;
      width: 22px;
      height: 22px;
    }
    .medal circle {
      fill: #6a4fc4;
      stroke: var(--paper);
      stroke-width: 2;
    }
    .medal path {
      fill: var(--sun);
    }
    .stars {
      position: absolute;
      left: 50%;
      bottom: -7px;
      translate: -50% 0;
      display: flex;
      padding: 1px 3px;
      border-radius: 99px;
      background: var(--paper);
      box-shadow: 0 1px 2px #2a214833;
    }
    .card:not(.is-beaten) .stars {
      display: none;
    }
    .stars svg {
      width: 13px;
      height: 13px;
      fill: #e7dcef;
    }
    .stars svg.is-on {
      fill: var(--gold);
      stroke: var(--amber-ink);
      stroke-width: 1.5;
    }
    @media (min-width: 800px) {
      .number {
        left: -6px;
        top: -7px;
        width: 18px;
        height: 18px;
        font-size: 11px;
      }
    }
    @media (max-width: 700px) {
      .book {
        margin: 0 -6px 2px;
        padding: 3px 6px 7px;
      }
      ul {
        gap: 9px 5px;
      }
      /* The header names the duel; only the current card keeps its number. */
      .number {
        width: 17px;
        height: 17px;
        left: -3px;
        top: -3px;
        font-size: 11px;
      }
      .card:not([aria-current='page']) .number {
        display: none;
      }
      .medal {
        width: 16px;
        height: 16px;
        right: -3px;
        top: -3px;
      }
      .stars {
        bottom: -6px;
        padding: 0 2px;
      }
      .stars svg {
        width: 9px;
        height: 9px;
      }
    }
  `,
})
export class DuelBook {
  readonly pages = input.required<readonly BookPage[]>();
  readonly current = input.required<number>();
  readonly label = input.required<string>();
  /** 3D pictures of the sprites, when they have been drawn. */
  readonly pictures = input<Readonly<Record<string, string>>>({});
  protected readonly slots = [1, 2, 3];
}
