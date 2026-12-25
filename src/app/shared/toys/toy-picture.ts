import { Component, computed, input } from '@angular/core';
import { SHEET_COLUMNS, SHEET_ROWS, SHEET_URL, sheetPlace, type ToyId } from './toy-list';

/** The picture of a thing: one cell of the sheet. Decoration: its name is in the label beside it. */
@Component({
  selector: 'app-toy-picture',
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
export class ToyPicture {
  readonly toy = input.required<ToyId>();
  protected readonly image = `url(${SHEET_URL})`;
  protected readonly size = `${SHEET_COLUMNS * 100}% ${SHEET_ROWS * 100}%`;
  protected readonly place = computed(() => {
    const [column, row] = sheetPlace(this.toy());
    return `${(column / (SHEET_COLUMNS - 1)) * 100}% ${(row / (SHEET_ROWS - 1)) * 100}%`;
  });
}
