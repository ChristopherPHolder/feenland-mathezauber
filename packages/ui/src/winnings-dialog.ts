import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';
import { Icon, IconKind } from './icon';

/** `gold` is for facts that now sit: its label can name several. */
export type WinningsAwardKind = 'completed' | 'mastery' | 'chapter' | 'gold';

export interface WinningsAward {
  readonly kind: WinningsAwardKind;
  readonly label: string;
}

const AWARD_ICON: Record<WinningsAwardKind, IconKind> = {
  completed: 'check',
  mastery: 'star',
  chapter: 'cup',
  gold: 'star',
};

/**
 * How the level went, shown over a game's finish card as soon as the level ends: big stars
 * that pop in one by one (the ones not won stay as empty outlines), the level's name and the
 * awards it brought. It opens itself; the button and Escape both emit `done`, and the caller
 * removes it. With a `stayLabel`, a second, quieter button emits `stay` instead, and so does
 * Escape: the main button then leads on (to the next game), the second one keeps the child here. Text arrives already translated; the game's name goes in the
 * `[uiWinningsGame]` slot.
 *
 *     <ui-winnings-dialog [heading]="..." [won]="2" [starsLabel]="..." [awards]="..."
 *       [goLabel]="..." (done)="close()">
 *       <p uiWinningsGame>The Mountain Gondola</p>
 *     </ui-winnings-dialog>
 */
@Component({
  selector: 'ui-winnings-dialog',
  imports: [Icon],
  template: `<dialog #dialog aria-labelledby="ui-winnings-title" (cancel)="cancel($event)">
    <div class="card">
      <ng-content select="[uiWinningsGame]" />
      <h2 id="ui-winnings-title">{{ heading() }}</h2>
      @if (subheading()) {
        <p class="subheading">{{ subheading() }}</p>
      }
      @if (stars(); as stars) {
        <div class="win-stars" role="img" [attr.aria-label]="starsLabel()">
          @for (slot of slots; track slot) {
            <span class="win-star" [class.earned]="slot <= stars.won" [style.--i]="slot"
              ><ui-icon kind="star"
            /></span>
          }
        </div>
        <p class="win-caption" aria-hidden="true">{{ starsLabel() }}</p>
      }
      @if (awards().length) {
        <ul class="win-awards">
          @for (award of awards(); track award.kind) {
            <li [class]="award.kind"><ui-icon [kind]="icon[award.kind]" />{{ award.label }}</li>
          }
        </ul>
      }
      <button class="button primary" type="button" (click)="done.emit()">
        {{ goLabel() }}<ui-icon kind="arrow" />
      </button>
      @if (stayLabel()) {
        <button class="button secondary stay" type="button" (click)="stay.emit()">
          {{ stayLabel() }}
        </button>
      }
    </div>
  </dialog>`,
  styles: `
    dialog {
      inset: 0;
      width: 100%;
      height: 100%;
      max-width: none;
      max-height: none;
      margin: 0;
      padding: max(12px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right))
        max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left));
      border: 0;
      background: transparent;
      overflow: auto;
    }
    dialog:modal {
      overscroll-behavior: contain;
    }
    dialog[open] {
      display: grid;
      place-items: center;
    }
    dialog::backdrop {
      overflow: hidden;
      overscroll-behavior: contain;
      background: rgb(23 37 85 / 0.5);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
    }
    .card {
      display: grid;
      justify-items: center;
      width: 100%;
      max-width: 440px;
      padding: 22px 22px 24px;
      border-radius: var(--radius-panel);
      background: var(--cream);
      box-shadow: var(--shadow-float);
      color: var(--ink);
      text-align: center;
    }
    h2 {
      margin: 0;
      font-size: 32px;
      line-height: 1.15;
    }
    .subheading {
      margin: 4px 0 0;
      font-size: 19px;
      font-weight: 700;
    }
    .win-stars {
      display: flex;
      justify-content: center;
      gap: 10px;
      margin: 18px 0 2px;
    }
    .win-star {
      width: 72px;
      height: 72px;
      color: var(--star-empty);
    }
    .win-star:nth-child(2) {
      translate: 0 -12px;
    }
    .win-star ui-icon {
      width: 100%;
      height: 100%;
    }
    .win-star.earned {
      color: var(--star-ink);
      filter: drop-shadow(0 4px 8px #e39b1040);
    }
    .win-star.earned ui-icon {
      fill: var(--star-fill);
    }
    @media (prefers-reduced-motion: no-preference) {
      .card {
        animation: rise 0.35s cubic-bezier(0.2, 0.9, 0.3, 1.1) both;
      }
      .win-star.earned {
        animation: pop 0.5s calc(var(--i) * 0.22s + 0.3s) cubic-bezier(0.3, 1.6, 0.6, 1) both;
      }
    }
    :host-context(.calm-motion) .card,
    :host-context(.calm-motion) .win-star.earned {
      animation: none;
    }
    @keyframes rise {
      from {
        scale: 0.85;
        opacity: 0;
      }
    }
    @keyframes pop {
      from {
        scale: 0.2;
        rotate: -30deg;
        opacity: 0;
      }
    }
    .win-caption {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      color: var(--muted);
    }
    .win-awards {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 8px;
      padding: 0;
      margin: 16px 0 0;
      list-style: none;
    }
    .win-awards li {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 14px 6px 10px;
      border-radius: var(--radius-pill);
      background: var(--success-ground);
      font-size: 15px;
      font-weight: 600;
    }
    .win-awards ui-icon {
      width: 20px;
      height: 20px;
    }
    .win-awards .mastery {
      background: var(--warm-ground);
    }
    .win-awards .chapter {
      background: var(--pink-ground);
    }
    .win-awards .gold {
      background: var(--night-sky);
      color: var(--page-cream);
    }
    .win-awards .gold ui-icon {
      color: var(--star-fill);
      fill: var(--star-fill);
    }
    .button {
      width: 100%;
      max-width: 300px;
      margin-top: 20px;
    }
    .button.stay {
      margin-top: 10px;
    }
    @media (max-height: 460px) {
      .card {
        padding: 14px 18px 16px;
      }
      h2 {
        font-size: 26px;
      }
      .win-star {
        width: 52px;
        height: 52px;
      }
      .win-stars {
        margin-top: 12px;
      }
      .win-awards {
        margin-top: 10px;
      }
      .button {
        margin-top: 12px;
      }
    }
  `,
})
export class WinningsDialog {
  readonly heading = input.required<string>();
  /** The level's own name, under the heading. */
  readonly subheading = input('');
  /** Stars won, 0 to 3; `null` for a level that gives no stars, which hides the row. */
  readonly won = input<number | null>(null);
  /** The stars in words, e.g. "2 of 3 stars", for the caption and for screen readers. */
  readonly starsLabel = input('');
  readonly awards = input<readonly WinningsAward[]>([]);
  readonly goLabel = input.required<string>();
  readonly done = output<void>();
  /** A second way out that stays here, for when the main button leads somewhere else. */
  readonly stayLabel = input('');
  readonly stay = output<void>();
  protected readonly slots = [1, 2, 3];
  protected readonly stars = computed(() => {
    const won = this.won();
    return won === null ? null : { won };
  });
  protected readonly icon = AWARD_ICON;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => {
      const dialog = this.dialog().nativeElement;
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      dialog.querySelector<HTMLElement>('.button.primary')?.focus({ preventScroll: true });
    });
  }

  /** Escape closes it the way that stays: the stay button when there is one. */
  protected cancel(event: Event) {
    event.preventDefault();
    if (this.stayLabel()) this.stay.emit();
    else this.done.emit();
  }
}
