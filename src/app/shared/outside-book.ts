import { Directive, effect, inject, TemplateRef, ViewContainerRef } from '@angular/core';
import { BookTrail } from '../core/schoolbook/book-trail';

/**
 * Shows its element only when the game was not opened from the school book. A book card plays
 * the one level that fits its pages, so a game's own level picker (`<ui-level-row
 * *appOutsideBook>`) must not let the child swap it for a harder one. Games opened from the hub
 * keep their pickers.
 */
@Directive({ selector: '[appOutsideBook]' })
export class OutsideBook {
  private readonly book = inject(BookTrail);
  private readonly template = inject(TemplateRef);
  private readonly container = inject(ViewContainerRef);
  private shown = false;

  constructor() {
    effect(() => {
      const show = this.book.stop() === undefined;
      if (show === this.shown) return;
      this.shown = show;
      if (show) this.container.createEmbeddedView(this.template);
      else this.container.clear();
    });
  }
}
