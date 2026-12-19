import { Component, ViewEncapsulation, input } from '@angular/core';

let nextRow = 0;

/**
 * What a player has collected in one game, on its start screen under the start button: a title,
 * a count line and a row of slots (the summit village's houses, the forest band, the night sky).
 * Every game shows it in the same place and frame; the slots are the game's own, projected as a
 * list (`ul` or `ol`), so each game keeps its art and colours. Anything else projected after the
 * list (a best-score line) flows under it.
 *
 * Styles are not encapsulated, so the frame can lay out the projected list: every class carries
 * the `ui-collection` prefix.
 */
@Component({
  selector: 'ui-collection-row',
  encapsulation: ViewEncapsulation.None,
  host: { class: 'ui-collection-row' },
  template: `<section class="ui-collection" [attr.aria-labelledby]="titleId">
    <h3 class="ui-collection-head" [id]="titleId">
      <span class="ui-collection-title">{{ heading() }}</span>
      @if (count()) {
        <span class="ui-collection-count">{{ count() }}</span>
      }
    </h3>
    <div class="ui-collection-slots"><ng-content /></div>
    @if (note()) {
      <p class="ui-collection-note">{{ note() }}</p>
    }
  </section>`,
  styles: `
    .ui-collection-row {
      display: block;
      min-width: 0;
      margin-top: 16px;
    }
    @media (max-width: 700px), (max-height: 500px) {
      .ui-collection-row {
        margin-top: 12px;
      }
    }
    .ui-collection {
      padding: 10px 14px 12px;
      border: 2px solid var(--parchment-deep);
      border-radius: var(--radius-surface);
      background: var(--parchment);
      color: var(--ink);
    }
    .ui-collection-head {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      column-gap: 10px;
      row-gap: 2px;
      margin: 0 0 8px;
      font-size: 16px;
      font-weight: 700;
      line-height: 1.25;
      text-transform: none;
      letter-spacing: normal;
    }
    .ui-collection-count {
      color: var(--muted);
      font-size: 14px;
      font-weight: 600;
    }
    .ui-collection-slots > ul,
    .ui-collection-slots > ol {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .ui-collection-slots > :not(ul, ol) {
      margin: 8px 0 0;
    }
    .ui-collection-note {
      margin: 8px 0 0;
      color: var(--muted);
      font-size: 14px;
      line-height: 1.35;
    }
  `,
})
export class CollectionRow {
  /** The collection's name, such as "Your summit village". */
  readonly heading = input.required<string>();
  /** How far along it is, such as "3 of 12 houses". */
  readonly count = input<string>();
  /** An optional line under the slots, such as what the next level brings. */
  readonly note = input<string>();

  protected readonly titleId = `ui-collection-${nextRow++}`;
}
