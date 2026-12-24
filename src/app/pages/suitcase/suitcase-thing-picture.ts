import { Component, computed, input } from '@angular/core';
import { SHEET_COLUMNS, SHEET_ROWS, SHEET_URL, thingPicture } from './suitcase-things';

/**
 * A thing's picture: one cell of the sheet drawn from the same 3D models that lie on the shelf
 * (`scripts/suitcase-things.cjs`). Decorative: the game writes the thing's name beside it.
 */
@Component({
  selector: 'app-thing-picture',
  template: '',
  styles: `
    :host {
      display: block;
      aspect-ratio: 1;
      background-repeat: no-repeat;
    }
  `,
  host: {
    'aria-hidden': 'true',
    '[style.background-image]': 'image',
    '[style.background-size]': 'size',
    '[style.background-position]': 'place()',
  },
})
export class ThingPicture {
  /** A thing's id, like `hat` or `scarf-blue`. */
  readonly thing = input.required<string>();
  protected readonly image = `url(${SHEET_URL})`;
  protected readonly size = `${SHEET_COLUMNS * 100}% ${SHEET_ROWS * 100}%`;
  protected readonly place = computed(() => thingPicture(this.thing()));
}
