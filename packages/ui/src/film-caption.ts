import { Component, computed, input } from '@angular/core';

/**
 * The line under a demo film. A film's captions differ in length, so on a narrow screen one takes
 * a line and the next takes two; the box is always as tall as the film's tallest caption, whatever
 * the language and the width, and nothing below the film moves while it plays (#432).
 *
 * Put it inside the film's own caption element, which keeps its font, alignment and place. The
 * captions that only hold the space are drawn from an attribute: they are not text on the page.
 */
@Component({
  selector: 'ui-film-caption',
  template: `@for (caption of sizers(); track caption) {
      <span class="sizer" [attr.data-caption]="caption" aria-hidden="true"></span>
    }
    <!-- A fresh span per caption: changing centred text in place counts as a layout shift. -->
    @for (caption of [text()]; track caption) {
      <span class="shown">{{ caption }}</span>
    }`,
  styles: `
    :host {
      display: grid;
      align-items: center;
    }
    .sizer,
    .shown {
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
  protected readonly sizers = computed(() => [...new Set(this.all())]);
}
