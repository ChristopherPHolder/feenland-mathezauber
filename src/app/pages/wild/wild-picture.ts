import { Component, computed, input } from '@angular/core';
import { type KindId, KINDS } from './wild-kinds';

export const SHEET_COLUMNS = 8;
const SHEET_ROWS = Math.ceil(KINDS.length / SHEET_COLUMNS);
const SHEET_URL = 'images/wild-kinds.webp';

/**
 * The picture of a plant or an animal: one cell of the sheet, drawn from its 3D model by
 * `scripts/wild-kinds.cjs`. Decoration: the name is in the label beside it.
 */
@Component({
  selector: 'app-wild-picture',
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
export class WildPicture {
  readonly kind = input.required<KindId>();
  protected readonly image = `url(${SHEET_URL})`;
  protected readonly size = `${SHEET_COLUMNS * 100}% ${SHEET_ROWS * 100}%`;
  protected readonly place = computed(() => {
    const n = KINDS.indexOf(this.kind());
    const [column, row] = [n % SHEET_COLUMNS, Math.floor(n / SHEET_COLUMNS)];
    return `${(column / (SHEET_COLUMNS - 1)) * 100}% ${(row / (SHEET_ROWS - 1)) * 100}%`;
  });
}

/** The nature photo that every level brings home, by the number of the level. */
export const PHOTOS: readonly KindId[] = [
  'hare',
  'flea',
  'grasshopper',
  'stickleback',
  'heron',
  'squirrel',
  'frog',
  'caterpillar',
  'owl',
  'otter',
  'zebra',
  'penguin',
  'fox',
  'orca',
  'herring',
  'marmot',
  'eagle',
  'bee',
  'hedgehog',
  'swallow',
];
