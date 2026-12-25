import { Component, computed, input } from '@angular/core';
import { Bits } from '../../shared/bits/bits-art';
import { faceBits, type Mouth } from './picky-bits';
import { BOOK } from './picky-book';
import { LOOKS, PAINT_BLOTS } from './picky-looks';
import {
  SHEET_COLUMNS,
  SHEET_ROWS,
  SHEET_URL,
  sheetPlace,
  type Taste,
  type ThingId,
} from './picky-things';

/** A thing's picture: one cell of the sheet. Decoration: its name is in the label beside it. */
@Component({
  selector: 'app-picky-thing',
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
export class PickyThing {
  readonly thing = input.required<ThingId>();
  protected readonly image = `url(${SHEET_URL})`;
  protected readonly size = `${SHEET_COLUMNS * 100}% ${SHEET_ROWS * 100}%`;
  protected readonly place = computed(() => {
    const [column, row] = sheetPlace(this.thing());
    return `${(column / (SHEET_COLUMNS - 1)) * 100}% ${(row / (SHEET_ROWS - 1)) * 100}%`;
  });
}

/** What somebody may like, as a sign. */
@Component({
  selector: 'app-picky-sign',
  template: `<svg viewBox="0 0 40 40" aria-hidden="true">
    @if (blot(); as color) {
      <path
        [attr.fill]="color"
        stroke="none"
        d="M20 4c5-1 6 3 9 4s8 3 7 9-1 7 0 11-5 8-10 6-7 3-13 1-9-5-8-11-2-8 1-13 8-6 14-7z"
      />
      <ellipse cx="14" cy="13" rx="4" ry="2.600" fill="#fff" opacity=".6" stroke="none" />
    } @else if (letter(); as one) {
      <rect x="4" y="4" width="32" height="32" rx="8" fill="#fff3c4" stroke="#b27a00" />
      <text x="20" y="29" text-anchor="middle">{{ one }}</text>
    } @else {
      @switch (taste()) {
        @case ('wheels') {
          <circle cx="20" cy="20" r="15" fill="#4b5068" stroke="none" />
          <circle cx="20" cy="20" r="9" fill="#f4e3c0" stroke="none" />
          <path d="M20 11v18M11 20h18M13.600 13.600l12.800 12.800M26.400 13.600L13.600 26.400" />
          <circle cx="20" cy="20" r="3" fill="#4b5068" stroke="none" />
        }
        @case ('flies') {
          <path
            fill="#dff1ff"
            d="M5 28C4 14 16 6 36 6c-1 5-4 7-7 8 1 4-3 7-7 7 0 4-4 6-8 5-3 1-6 1-9 2z"
          />
          <path d="M9 24c4-6 10-9 17-11" />
          <path d="M8 34h9M21 32h8" stroke="#6aaee0" />
        }
        @case ('water') {
          <path
            fill="#7cc6ff"
            stroke="none"
            d="M3 16q4.300-7 8.500 0t8.500 0 8.500 0 8.500 0v20H3z"
          />
          <path stroke="#1b6fae" d="M3 16q4.300-7 8.500 0t8.500 0 8.500 0 8.500 0" />
          <path stroke="#fff" d="M9 25q3-4 6 0t6 0M20 32q3-4 6 0t6 0" />
        }
        @case ('animal') {
          <g fill="#8a5a3c" stroke="none">
            <path d="M20 19c6 0 11 6 10 11s-6 4-10 4-9 1-10-4 4-11 10-11z" />
            <ellipse
              cx="8.500"
              cy="17.500"
              rx="4"
              ry="5.200"
              transform="rotate(-20 8.500 17.500)"
            />
            <ellipse cx="16" cy="10" rx="4" ry="5.600" transform="rotate(-6 16 10)" />
            <ellipse cx="25" cy="10" rx="4" ry="5.600" transform="rotate(8 25 10)" />
            <ellipse cx="32" cy="17.500" rx="4" ry="5.200" transform="rotate(20 32 17.500)" />
          </g>
        }
        @case ('food') {
          <circle cx="20" cy="20" r="11" fill="#fff" />
          <circle cx="20" cy="20" r="6" stroke="#c3cad8" />
          <path d="M4 6v7q0 3 2 3t2-3V6M6 16v18M35 34V6q-4 3-3 13h3" />
        }
        @case ('fruit') {
          <path
            fill="#b7e08a"
            d="M20 13c4-4 14-3 14 8 0 8-6 14-10 14-2 0-2-1-4-1s-2 1-4 1C12 35 6 29 6 21c0-11 10-12 14-8z"
          />
          <path d="M20 13q0-6 4-9M22 8q6-4 11 0-6 4-11 0z" fill="#6fae3f" />
        }
        @case ('round') {
          <circle cx="20" cy="20" r="14" fill="#f3e9ff" stroke="#6a3fb3" stroke-width="3.500" />
          <path stroke="#6a3fb3" d="M12 17q2-6 8-7" />
        }
        @case ('light') {
          <path fill="#ffe27a" d="M20 9a9 9 0 0 0-5 16.500V29h10v-3.500A9 9 0 0 0 20 9z" />
          <path d="M15.500 33h9M20 2v3M5 18h3M32 18h3M8 6l2.500 2.500M32 6l-2.500 2.500" />
        }
        @case ('music') {
          <path d="M15 30V8l17-4v22" fill="none" stroke-width="3" />
          <path d="M15 14l17-4" stroke-width="3" />
          <ellipse cx="11" cy="30" rx="5" ry="4" fill="#2b2140" />
          <ellipse cx="28" cy="26" rx="5" ry="4" fill="#2b2140" />
        }
        @case ('wear') {
          <path d="M20 14v-3q5-1 4-5t-6-2" fill="none" />
          <path d="M20 14L3 27q-1 4 3 4h28q4 0 3-4z" fill="#ffd2a3" />
          <path d="M9 31v5h22v-5" fill="#e7609c" />
        }
        @case ('cold') {
          <g stroke="#1f7fb8" stroke-width="3">
            <path d="M20 3v34M5.300 11.500l29.400 17M34.700 11.500l-29.400 17" />
            <path
              d="M15 6l5 5 5-5M15 34l5-5 5 5M5 18l7-2-2-7M35 22l-7 2 2 7M35 18l-7-2 2-7M5 22l7 2-2 7"
              stroke-width="2.200"
            />
          </g>
        }
        @case ('legs') {
          <path d="M5 13q0-4 4-4h22q4 0 4 4v5q0 3-3 3H8q-3 0-3-3z" fill="#e8c9a4" />
          <path d="M9 21v13M16 21v13M24 21v13M31 21v13" stroke-width="4" />
        }
      }
    }
  </svg>`,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }
    svg {
      fill: none;
      stroke: #2b2140;
      stroke-width: 2.2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    text {
      font-size: 25px;
      font-weight: 800;
      fill: #2b2140;
      stroke: none;
    }
  `,
})
export class PickySign {
  readonly taste = input.required<Taste>();
  protected readonly blot = computed(
    () => (PAINT_BLOTS as Readonly<Record<string, string>>)[this.taste()] ?? null,
  );
  protected readonly letter = computed(() =>
    this.taste().startsWith('letter:') ? this.taste().slice(7) : null,
  );
}

/** A monster's face, for the plates in the desk. */
@Component({
  selector: 'app-picky-face',
  imports: [Bits],
  template: `<svg viewBox="-1.180 -2.300 2.360 2.360" aria-hidden="true">
    <g [appBits]="bits()" />
  </svg>`,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }
  `,
})
export class PickyFace {
  /** Its number in `LOOKS`. */
  readonly look = input.required<number>();
  readonly mouth = input<Mouth>('smile');
  protected readonly bits = computed(() => faceBits(LOOKS[this.look()]!, this.mouth()));
}

/** A picky animal of the book, with the one thing it eats. */
@Component({
  selector: 'app-picky-animal',
  imports: [Bits],
  template: `<svg viewBox="-1.100 -1.100 2.200 2.200" aria-hidden="true">
    <rect x="-1.100" y="-1.100" width="2.200" height="2.200" rx=".3" [attr.fill]="one().ground" />
    <g [appBits]="one().bits" />
  </svg>`,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }
  `,
})
export class PickyAnimal {
  readonly animal = input.required<number>();
  protected readonly one = computed(() => BOOK[this.animal() - 1]!);
}
