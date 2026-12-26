import { Component, computed, inject } from '@angular/core';
import { LocaleService } from '../core/locale';
import { moveText } from '../core/site/move-messages';
import { MoveNotice } from '../core/site/move-notice';

/** The footer's link on the old address: it opens the "We've moved" notice on any page. */
@Component({
  selector: 'app-move-link',
  template: `<button class="move-link" type="button" (click)="notice.open()">{{ text() }}</button>`,
  styles: `
    :host {
      display: contents;
    }
  `,
})
export class MoveLink {
  private readonly i = inject(LocaleService);
  protected readonly notice = inject(MoveNotice);
  protected readonly text = computed(() => moveText(this.i.locale(), 'footerLink'));
}
