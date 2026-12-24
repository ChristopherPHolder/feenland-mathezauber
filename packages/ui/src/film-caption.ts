import { Component, computed, input } from '@angular/core';

/**
 * The line under a demo film. A film's captions differ in length, so on a narrow screen one takes
 * a line and the next takes two; the box is always as tall as the film's tallest caption, whatever
 * the language and the width, and nothing below the film moves while it plays (#432).
 *
 * Put it inside the film's own caption element, which keeps its font, alignment and place. All
 * captions lie on top of each other and one shows. The hidden ones only hold the space: they are
 * drawn from an attribute, so they are not text on the page. Each caption keeps its own element,
 * because changing centred text in place counts as a layout shift.
 */
@Component({
  selector: 'ui-film-caption',
  template: `@for (caption of captions(); track $index) {
    @if (caption === text()) {
      <span class="caption-line">{{ caption }}</span>
    } @else {
      <span class="caption-line sizer" [attr.data-caption]="caption" aria-hidden="true"></span>
    }
  }`,
  styles: `
    :host {
      display: grid;
      align-items: center;
    }
    .caption-line {
      grid-area: 1 / 1;
      min-width: 0;
      text-wrap: balance;
    }
    .sizer {
      visibility: hidden;
    }
    .sizer::before {
      content: attr(data-caption);
    }
  `,
})
export class FilmCaption {
  /** The caption on screen now. */
  readonly text = input.required<string>();
  /** Every caption the film shows, in any order; repeats are fine. */
  readonly all = input.required<readonly string[]>();
  protected readonly captions = computed(() => [...new Set([...this.all(), this.text()])]);
}
