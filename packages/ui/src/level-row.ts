import { Component, ViewEncapsulation, input } from '@angular/core';

/**
 * The row of numbered level buttons at the top of a game's start screen. The game projects one
 * link (or button) per level with the class `ui-level`, so it keeps its own router links, labels
 * and clicks; this component lays them out and gives every game the same look.
 *
 * - The level on screen is marked with `aria-current="page"` on a link or `aria-pressed="true"` on
 *   a button, and shows in the app pink.
 * - The row wraps into balanced lines (17 levels become 9 + 8, never 15 + 2) and stays one line
 *   when they all fit.
 * - From seventeen levels on they are a little smaller where the screen is low, so a game with twenty
 *   levels needs no more room than one with fourteen.
 * - A level may carry a small badge in its corner: project an element with the class
 *   `ui-level-badge` inside it (Magic Walls' gold star).
 * - A game may tint the ring of the other levels with `--ui-level-ring`, and the hover fill with
 *   `--ui-level-hover`.
 *
 * Styles are not encapsulated, so they reach the projected levels: every class carries the
 * `ui-level` prefix.
 */
@Component({
  selector: 'ui-level-row',
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'ui-level-row',
    '[attr.role]': 'role()',
    '[attr.aria-label]': 'label()',
  },
  template: `<div class="ui-level-lines"><ng-content /></div>`,
  styles: `
    .ui-level-row {
      display: block;
      container-type: inline-size;
      min-width: 0;
      margin-bottom: 14px;
    }
    @media (max-width: 700px), (max-height: 500px) {
      .ui-level-row {
        margin-bottom: 8px;
      }
    }
    /* The levels are inline boxes, so the browser balances the lines like a heading's words. */
    .ui-level-lines {
      margin: -4px;
      font-size: 0;
      line-height: 0;
      text-align: center;
      text-wrap: balance;
    }
    .ui-level {
      --ui-level-size: 46px;
      position: relative;
      display: inline-grid;
      place-items: center;
      box-sizing: border-box;
      width: var(--ui-level-size);
      min-width: var(--ui-level-size);
      height: var(--ui-level-size);
      min-height: var(--ui-level-size);
      margin: 4px;
      padding: 0;
      border: 2px solid var(--ui-level-ring, var(--lagoon));
      border-radius: var(--radius-round);
      background: var(--paper);
      color: var(--ink);
      font: inherit;
      font-size: 20px;
      font-weight: 600;
      line-height: 1;
      text-decoration: none;
      vertical-align: top;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
    }
    /* On a small screen the circle shrinks; the finger still gets 44px, through the gap. */
    .ui-level::after {
      content: '';
      position: absolute;
      inset-block: calc((var(--ui-level-size) - 44px) / 2 - 2px);
      inset-inline: calc(var(--ui-level-gap, 8px) / -2 - 2px);
      border-radius: inherit;
    }
    .ui-level:hover {
      background: var(--ui-level-hover, var(--lagoon-ground));
    }
    .ui-level:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 2px;
    }
    .ui-level[aria-current='page'],
    .ui-level[aria-pressed='true'] {
      border-color: var(--pink);
      background: var(--pink);
      color: var(--paper);
    }
    .ui-level-badge {
      position: absolute;
      top: -5px;
      right: -5px;
      display: grid;
      place-items: center;
      width: 18px;
      height: 18px;
      pointer-events: none;
    }
    .ui-level-badge > * {
      width: 100%;
      height: 100%;
    }
    /* A sideways phone has little height: smaller levels keep the start button in view. */
    @media (max-height: 500px) {
      .ui-level {
        --ui-level-size: 36px;
        --ui-level-gap: 8px;
        margin: calc(var(--ui-level-gap) / 2);
        font-size: 16px;
      }
    }
    /*
     * A phone gets smaller levels; their hit area reaches into the gap to 44 px. A game whose card must
     * fit one phone screen may shrink them further with --ui-level-small and --ui-level-small-gap.
     */
    @container (max-width: 459px) {
      .ui-level-lines {
        margin: calc(var(--ui-level-small-gap, 6px) / -2);
      }
      .ui-level {
        --ui-level-size: var(--ui-level-small, 38px);
        --ui-level-gap: var(--ui-level-small-gap, 6px);
        margin: calc(var(--ui-level-gap) / 2);
        font-size: max(14px, calc(var(--ui-level-size) * 0.42));
      }
      .ui-level-badge {
        top: -4px;
        right: -4px;
        width: 15px;
        height: 15px;
      }
    }
    /*
     * A small phone on its side, in a browser with its bars: up to 16 levels stay on one line, or
     * the start button slips below the edge.
     */
    @media (max-height: 360px) and (orientation: landscape) {
      .ui-level-lines {
        margin: -2px;
      }
      .ui-level {
        --ui-level-size: 32px;
        --ui-level-gap: 4px;
        margin: calc(var(--ui-level-gap) / 2);
        font-size: 15px;
      }
    }
    /*
     * More than sixteen levels: on a low screen they shrink a little and so stay on one line of up to
     * twenty, or on two lines of ten on a small phone held upright.
     */
    @media (max-height: 800px) and (orientation: landscape) {
      .ui-level-lines:has(> .ui-level:nth-child(17)) > .ui-level {
        --ui-level-gap: 4px;
        --ui-level-size: clamp(27px, calc(100cqi / 20 - 4.2px), 44px);
        margin: 2px;
        font-size: max(14px, calc(var(--ui-level-size) * 0.42));
      }
    }
    @media (max-height: 360px) and (orientation: landscape) {
      .ui-level-lines:has(> .ui-level:nth-child(17)) > .ui-level {
        --ui-level-gap: 3px;
        --ui-level-size: clamp(22px, calc(100cqi / 20 - 3.2px), 32px);
        margin: 1.5px;
        font-size: 13px;
      }
    }
    @media (max-height: 700px) and (max-width: 520px) {
      .ui-level-lines:has(> .ui-level:nth-child(17)) > .ui-level {
        --ui-level-gap: 4px;
        --ui-level-size: clamp(26px, calc(100cqi / 10 - 4.2px), 38px);
        margin: 2px;
        font-size: max(14px, calc(var(--ui-level-size) * 0.42));
      }
    }
  `,
})
export class LevelRow {
  /** What the row is called for screen readers, such as "All levels". */
  readonly label = input.required<string>();
  /** `navigation` when the levels are links to other pages, `group` when they are buttons. */
  readonly role = input<'navigation' | 'group'>('navigation');
}
