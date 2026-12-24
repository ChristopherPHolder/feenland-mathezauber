import { Component, computed, input } from '@angular/core';
import type { Art } from './fair-art';

/** Draws a picture's pieces inside any svg. */
@Component({
  // An attribute, because an svg only takes its own elements.
  selector: 'g[appFairPieces]',
  template: `@for (piece of appFairPieces(); track $index) {
    <svg:path
      [attr.d]="piece.d"
      [attr.fill]="piece.fill ?? 'none'"
      [attr.stroke]="piece.stroke"
      [attr.stroke-width]="piece.w"
      [attr.transform]="piece.t"
      [attr.opacity]="piece.o"
      stroke-linejoin="round"
      stroke-linecap="round"
    />
  }`,
})
export class FairPieces {
  readonly appFairPieces = input.required<Art>();
}

/** One picture of the fair on its own, square, or wider for a row of lanterns. */
@Component({
  selector: 'app-fair-art',
  imports: [FairPieces],
  template: `<svg [attr.viewBox]="view()" aria-hidden="true"><g [appFairPieces]="art()" /></svg>`,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
    }
  `,
})
export class FairArt {
  readonly art = input.required<Art>();
  /** How many times wider than high. */
  readonly wide = input(1);
  protected readonly view = computed(() => {
    const half = 52 * this.wide();
    return `${-half} -52 ${half * 2} 104`;
  });
}
