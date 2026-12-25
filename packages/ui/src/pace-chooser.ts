import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  TemplateRef,
  ViewEncapsulation,
  computed,
  contentChild,
  input,
  model,
} from '@angular/core';

/** One card of a pace chooser, worded by the caller in the reader's language. */
export interface PaceOption<T extends string = string> {
  readonly id: T;
  readonly title: string;
  /** The small line under the title, such as "About 20 s per potion". */
  readonly detail?: string;
  /** A short extra tag under the detail, such as "Peeks are free". */
  readonly badge?: string;
}

/** What a projected `<ng-template>` icon gets for each card. */
export interface PaceIconContext<T extends string = string> {
  readonly $implicit: PaceOption<T>;
  readonly index: number;
  readonly selected: boolean;
}

let nextChooser = 0;

/**
 * The "do you want a timer?" chooser of a game's start screen: a labelled group of three or four
 * radio cards, each with the game's own picture, a title and a detail line, and an optional help
 * line under the row. The cards always share one row; on a phone they shrink to picture and
 * title, and the details are left to screen readers. The game keeps its own pace, words and storage: bind `[value]` and listen to
 * `(valueChange)`, or use `[(value)]`.
 *
 * Pictures come from an `<ng-template let-option let-index="index">` projected inside, so each
 * game keeps drawing its own (and styling it from its own CSS). An SVG picture is fitted to the
 * card; a picture made of other elements sizes itself.
 *
 * Styles are not encapsulated, so that the picture slot can size a projected SVG: every class
 * here carries the `ui-pace-` prefix.
 */
@Component({
  selector: 'ui-pace-chooser',
  imports: [NgTemplateOutlet],
  encapsulation: ViewEncapsulation.None,
  host: { class: 'ui-pace-chooser' },
  template: `<fieldset class="ui-pace-group" [attr.aria-describedby]="describedBy()">
    <legend class="ui-pace-heading">{{ heading() }}</legend>
    <div class="ui-pace-frame">
      <div class="ui-pace-options">
        @for (option of options(); track option.id; let index = $index) {
          @let selected = option.id === value();
          <label class="ui-pace-card" [class.is-selected]="selected">
            <input
              class="ui-pace-radio"
              type="radio"
              [name]="groupName()"
              [value]="option.id"
              [checked]="selected"
              (change)="value.set(option.id)"
            />
            @if (icon(); as picture) {
              <span class="ui-pace-icon" aria-hidden="true">
                <ng-container
                  [ngTemplateOutlet]="picture"
                  [ngTemplateOutletContext]="{ $implicit: option, index, selected }"
                />
              </span>
            }
            <span class="ui-pace-words">
              <strong class="ui-pace-title">{{ option.title }}</strong>
              @if (option.detail) {
                <span class="ui-pace-detail">{{ option.detail }}</span>
              }
              @if (option.badge) {
                <span class="ui-pace-badge">{{ option.badge }}</span>
              }
            </span>
          </label>
        }
      </div>
    </div>
    @if (help()) {
      <p class="ui-pace-help" [id]="helpId">{{ help() }}</p>
    }
    @if (note()) {
      <p class="sr-only" [id]="noteId">{{ note() }}</p>
    }
  </fieldset>`,
  styles: `
    .ui-pace-chooser {
      display: block;
      min-width: 0;
    }
    .ui-pace-group {
      margin: 0;
      padding: 0;
      border: 0;
      min-width: 0;
    }
    .ui-pace-heading {
      padding: 0;
      margin-bottom: 6px;
      font-size: 17px;
      font-weight: 700;
      line-height: 1.25;
      color: var(--ink);
    }
    .ui-pace-frame {
      container-type: inline-size;
    }
    .ui-pace-options {
      display: grid;
      grid-auto-columns: minmax(0, 1fr);
      grid-auto-flow: column;
      gap: 8px;
    }
    .ui-pace-card {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
      min-height: 92px;
      padding: 10px 6px 8px;
      border: 2px solid var(--lagoon);
      border-radius: var(--radius-surface);
      background: var(--paper);
      color: var(--ink);
      cursor: pointer;
      line-height: 1.2;
      text-align: center;
      -webkit-tap-highlight-color: transparent;
    }
    .ui-pace-card:hover {
      background: var(--lagoon-ground);
    }
    .ui-pace-card.is-selected {
      border-color: var(--success-strong);
      background: var(--success-ground);
      box-shadow: inset 0 0 0 1px var(--success-strong);
    }
    .ui-pace-card:has(.ui-pace-radio:focus-visible) {
      outline: 3px solid var(--focus);
      outline-offset: 3px;
    }
    .ui-pace-radio {
      position: absolute;
      top: 6px;
      right: 6px;
      width: 15px;
      height: 15px;
      margin: 0;
      accent-color: var(--success-strong);
      cursor: pointer;
      /* Room for a game's sticky start button when the keyboard scrolls a card into view. */
      scroll-margin-block: 24px 120px;
    }
    .ui-pace-radio:focus-visible {
      outline: none;
    }
    /* Side padding keeps a wide picture clear of the radio in the corner. */
    .ui-pace-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      align-self: stretch;
      height: 32px;
      padding-inline: 14px;
      min-width: 0;
    }
    .ui-pace-icon > svg {
      display: block;
      width: auto;
      height: 100%;
      max-width: 100%;
    }
    .ui-pace-words {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
      max-width: 100%;
    }
    .ui-pace-title {
      max-width: 100%;
      font-size: 15px;
      font-weight: 700;
      hyphens: auto;
      overflow-wrap: break-word;
    }
    .ui-pace-detail {
      font-size: 12.5px;
      color: var(--muted);
    }
    .ui-pace-badge {
      margin-top: 2px;
      padding: 1px 7px;
      border-radius: var(--radius-pill);
      background: var(--warm-ground);
      color: var(--amber-ink);
      font-size: 11.5px;
      font-weight: 700;
    }
    .ui-pace-help {
      margin: 6px 0 0;
      color: var(--muted);
      font-size: 14px;
      line-height: 1.35;
    }
    /* A phone on its side, on a page with two choosers: the details are left to screen readers. */
    @media (max-height: 520px) and (orientation: landscape) {
      .ui-pace-chooser.is-low {
        .ui-pace-heading {
          margin-bottom: 2px;
          font-size: 15px;
        }
        .ui-pace-card {
          min-height: 0;
          padding: 4px;
          gap: 1px;
        }
        .ui-pace-icon {
          height: 24px;
        }
        .ui-pace-title {
          font-size: 13.5px;
        }
        .ui-pace-detail {
          position: absolute;
          width: 1px;
          height: 1px;
          overflow: hidden;
          clip-path: inset(50%);
          white-space: nowrap;
        }
      }
    }
    /* A phone keeps the cards on one row: smaller, with the details left to screen readers. */
    @container (max-width: 359px) {
      .ui-pace-options {
        gap: 6px;
      }
      .ui-pace-card {
        min-height: 64px;
        padding: 8px 4px 6px;
        gap: 3px;
      }
      .ui-pace-radio {
        top: 4px;
        right: 4px;
        width: 13px;
        height: 13px;
      }
      .ui-pace-icon {
        height: 24px;
      }
      .ui-pace-title {
        font-size: 13.5px;
      }
      .ui-pace-detail,
      .ui-pace-badge {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
    }
    /* Hardly any room, beside the film on the smallest phones: two by two, or words break up. */
    @container (max-width: 215px) {
      .ui-pace-options {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        grid-auto-flow: row;
        gap: 4px;
      }
      .ui-pace-card {
        min-height: 44px;
        padding: 3px;
        gap: 0;
      }
      .ui-pace-icon {
        height: 18px;
      }
    }
    @media (max-height: 360px) and (orientation: landscape) {
      .ui-pace-heading {
        margin-bottom: 2px;
        font-size: 15px;
      }
    }
    /* There the start button counts more than the line that explains the choice. */
    @media (max-height: 360px) and (max-width: 600px) and (orientation: landscape) {
      .ui-pace-help {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: 0;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
    }
  `,
})
export class PaceChooser<T extends string = string> {
  /** The cards, in order: usually no timer first, then slow to fast. */
  readonly options = input.required<readonly PaceOption<T>[]>();
  /** The chosen card's id. */
  readonly value = model.required<T>();
  /** The question above the cards, such as "Do you want a timer?". */
  readonly heading = input.required<string>();
  /** An optional line under the cards, also read out with the group. */
  readonly help = input<string>();
  /** More about the stakes, only for screen readers (read out with the group). */
  readonly note = input<string>();
  /** The radio group's name; a unique one by default. */
  readonly name = input<string>();

  /** The picture for each card, drawn by the game. */
  protected readonly icon = contentChild<TemplateRef<PaceIconContext<T>>>(TemplateRef);

  private readonly id = `ui-pace-${nextChooser++}`;
  protected readonly helpId = `${this.id}-help`;
  protected readonly noteId = `${this.id}-note`;
  protected readonly describedBy = computed(
    () =>
      [this.help() && this.helpId, this.note() && this.noteId].filter(Boolean).join(' ') || null,
  );
  protected readonly groupName = computed(() => this.name() ?? this.id);
}
