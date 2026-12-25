import { Component, input } from '@angular/core';

/**
 * The bar above a game: a way out on the left, the game's title in the middle and its actions
 * on the right. It only lays them out; the caller projects the way out (`[uiGameBarBack]`) and
 * the actions (everything else).
 *
 * The way out should be a link or button styled with the `ui-pill` class, so it matches the
 * actions. Put its text in a `.ui-pill-label` span: on a phone the label is hidden visually
 * and the pill turns round, but screen readers still hear it.
 *
 * A game that puts the bar beside its board makes the box around it a container named
 * `game-bar` (`container: game-bar / inline-size`): in a narrow one the bar goes as compact as
 * on a phone, and only the title is seen.
 */
@Component({
  selector: 'ui-game-bar',
  template: `<ng-content select="[uiGameBarBack]" />
    <div class="titles">
      <h1 [id]="titleId()">{{ title() }}</h1>
      @if (detail()) {
        <p>
          {{ detail() }}
          @if (extra()) {
            <span class="extra">{{ ' · ' + extra() }}</span>
          }
        </p>
      }
    </div>
    <div class="actions"><ng-content /></div>`,
  styles: `
    :host {
      display: grid;
      grid-template-columns: auto 1fr auto;
      align-items: center;
      gap: 12px;
    }
    .titles {
      min-width: 0;
      text-align: center;
    }
    h1 {
      font-size: clamp(22px, 3vw, 30px);
      line-height: 1.15;
      margin: 0;
      text-wrap: balance;
      /* Only a name that is too long for a line of its own. */
      hyphens: auto;
      hyphenate-limit-chars: 17 6 6;
    }
    p {
      margin: 4px 0 0;
      color: var(--muted);
      font-size: 15px;
      line-height: 1.4;
    }
    .actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    @media (max-width: 540px) {
      :host {
        gap: 8px;
      }
      h1 {
        font-size: clamp(17px, 4.8vw, 20px);
      }
      p {
        font-size: 13px;
        text-wrap: balance;
      }
      /* Phones keep the extra detail for screen readers only, so the bar stays short. */
      .extra {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      .actions {
        gap: 6px;
      }
    }
    /* A small phone, or one with the browser's bars open: a detail that wraps costs less. */
    @media (max-width: 540px) and (max-height: 720px) {
      p {
        margin-top: 2px;
        line-height: 1.2;
      }
    }
    /* The smallest phones: the detail keeps to one line. */
    @media (max-width: 540px) and (max-height: 640px) {
      p {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }
    @container game-bar (max-width: 420px) {
      :host {
        gap: 6px;
      }
      h1 {
        font-size: 17px;
      }
      p {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      .actions {
        gap: 6px;
      }
    }
  `,
})
export class GameBar {
  readonly title = input.required<string>();
  readonly detail = input('');
  /**
   * More detail after `detail`, such as a track name. It shows where the bar has room; on
   * phones only screen readers get it, so the bar keeps to one line of detail.
   */
  readonly extra = input('');
  /** The id the surrounding game section labels itself by. */
  readonly titleId = input('game-title');
}
