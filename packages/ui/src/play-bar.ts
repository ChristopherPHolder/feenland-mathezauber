import { Component, input, output } from '@angular/core';

/** What a game's score counts: points (a gold sparkle), coins (a gold coin) or gems (a blue gem). */
export type PlayBarScoreKind = 'points' | 'coins' | 'gems';

/**
 * The row above a game's play area, the same in every game: the round's progress on the left,
 * the game's own chips (a bonus, a timer), the score chip, any extra action, and the round "?"
 * help button on the far right. It stays on one row on a phone: the progress shrinks first.
 *
 * The caller projects the progress (`[uiPlayBarProgress]`), its chips (everything else), a
 * badge on the score (`[uiPlayBarScoreBadge]`) and extra buttons (`[uiPlayBarAction]`). The
 * score arrives already formatted; the word for it (`scoreLabel`) is only read out, the chip
 * shows an icon. An empty score takes the chip away, for a round that is not scored. Tint the "?" with `--play-bar-accent` on the host.
 */
@Component({
  selector: 'ui-play-bar',
  template: `<div class="progress"><ng-content select="[uiPlayBarProgress]" /></div>
    <ng-content />
    @if (score() !== '') {
      <p class="points" [class.bump]="bump()" [class.is-boosted]="boosted()">
        <svg class="score-icon" viewBox="0 0 24 24" aria-hidden="true">
          @if (scoreKind() === 'coins') {
            <circle class="coin" cx="12" cy="12" r="10" />
            <circle class="coin-rim" cx="12" cy="12" r="6.5" />
          } @else if (scoreKind() === 'gems') {
            <path class="gem" d="M6.500 3.500h11L22.500 10 12 21.500 1.500 10z" />
            <path class="gem-cut" d="M1.500 10h21M8.500 10 12 21.500 15.500 10 12 3.500z" />
          } @else {
            <path
              class="sparkle"
              d="M12 1.5 14.8 9.2 22.5 12l-7.7 2.8L12 22.5l-2.8-7.7L1.5 12l7.7-2.8z"
            />
          }
        </svg>
        <span class="sr-only">{{ scoreLabel() }}</span>
        <strong>{{ score() }}</strong>
        <ng-content select="[uiPlayBarScoreBadge]" />
      </p>
    }
    <ng-content select="[uiPlayBarAction]" />
    <button
      type="button"
      class="help"
      [attr.aria-label]="helpLabel()"
      [title]="helpLabel()"
      (click)="help.emit()"
    >
      ?
    </button>`,
  styles: `
    :host {
      --play-bar-accent-default: var(--violet);
      display: flex;
      align-items: center;
      gap: 8px 10px;
      min-width: 0;
    }
    .progress {
      display: flex;
      align-items: center;
      flex: 1 1 auto;
      min-width: 0;
    }
    .points {
      position: relative;
      display: flex;
      align-items: center;
      gap: 6px;
      flex: none;
      margin: 0;
      padding: 4px 14px 4px 10px;
      min-height: 44px;
      border-radius: var(--radius-pill);
      background: var(--paper);
      box-shadow: var(--shadow-rest);
      white-space: nowrap;
    }
    .points.is-boosted {
      box-shadow:
        0 0 0 3px var(--paper),
        0 0 0 6px var(--pink);
    }
    .score-icon {
      width: 24px;
      height: 24px;
      flex: none;
    }
    .sparkle,
    .coin {
      fill: var(--gold);
      stroke: var(--gold-deep);
      stroke-width: 1.5;
      stroke-linejoin: round;
    }
    .gem {
      fill: #7fd3f2;
      stroke: #2f7fa8;
      stroke-width: 1.5;
      stroke-linejoin: round;
    }
    .gem-cut {
      fill: none;
      stroke: #2f7fa8;
      stroke-width: 1.2;
      stroke-linejoin: round;
    }
    .coin-rim {
      fill: none;
      stroke: var(--gold-deep);
      stroke-width: 1.5;
    }
    strong {
      min-width: 2ch;
      font-size: 22px;
      line-height: 1;
      color: var(--amber-ink);
      font-variant-numeric: tabular-nums;
    }
    .help {
      display: grid;
      place-items: center;
      flex: none;
      min-width: 44px;
      min-height: 44px;
      padding: 0;
      border: 2px solid currentColor;
      border-radius: 50%;
      background: var(--paper);
      color: var(--play-bar-accent, var(--play-bar-accent-default));
      font: 600 24px/1 var(--font-sans);
      box-shadow: var(--shadow-rest);
      cursor: pointer;
    }
    .help:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 3px;
    }
    @media (forced-colors: active) {
      .points {
        border: 1px solid CanvasText;
      }
    }
    @media (max-width: 540px), (orientation: landscape) and (max-height: 520px) {
      :host {
        gap: 6px;
      }
      .points {
        gap: 4px;
        padding: 2px 10px 2px 8px;
      }
      .score-icon {
        width: 20px;
        height: 20px;
      }
      strong {
        font-size: 19px;
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      .points.bump strong {
        animation: play-bar-bump 0.5s ease-out;
      }
    }
    :host-context(.calm-motion) .points.bump strong {
      animation: none;
    }
    @keyframes play-bar-bump {
      40% {
        transform: scale(1.35);
      }
    }
  `,
})
export class PlayBar {
  /** The score, already formatted for the player's language. */
  readonly score = input.required<string>();
  /** The word for the score, read out before it: "Points", "Coins". */
  readonly scoreLabel = input.required<string>();
  readonly scoreKind = input<PlayBarScoreKind>('points');
  /** Pops the number, e.g. while a right answer's points land. */
  readonly bump = input(false);
  /** A pink ring around the score, e.g. while a bonus doubles it. */
  readonly boosted = input(false);
  /** The help button's spoken label and tooltip, e.g. "How to play". */
  readonly helpLabel = input.required<string>();
  /** The "?" was pressed: open the game's help. */
  readonly help = output();
}
