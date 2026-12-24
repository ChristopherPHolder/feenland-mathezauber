import { Component, computed, input } from '@angular/core';
import type { TripId } from './suitcase-levels';
import { stickerUrl } from './suitcase-stickers';

/** A travel sticker, or the empty place where one will go. Decorative. */
@Component({
  selector: 'app-suitcase-sticker',
  template: '',
  styles: `
    :host {
      display: block;
      aspect-ratio: 1;
      background: center / contain no-repeat;
    }
    :host(.is-empty) {
      box-sizing: border-box;
      border: 2px dashed #a58a6a;
      border-radius: 50%;
      background: #f4ead8;
    }
  `,
  host: {
    'aria-hidden': 'true',
    '[class.is-empty]': '!stuck()',
    '[style.background-image]': 'image()',
  },
})
export class SuitcaseSticker {
  readonly trip = input.required<TripId>();
  readonly stuck = input(true);
  protected readonly image = computed(() =>
    this.stuck() ? `url("${stickerUrl(this.trip())}")` : null,
  );
}
