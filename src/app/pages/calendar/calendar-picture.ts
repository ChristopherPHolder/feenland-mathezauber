import { Component, computed, input } from '@angular/core';
import { type Art, GAGS, thingArt, tiloArt, VISITOR_ART } from './calendar-art';
import type { Thing } from './calendar-scores';
import type { Visitor } from './calendar-tasks';

export type Picture =
  | { readonly is: 'thing'; readonly thing: Thing | null }
  | { readonly is: 'visitor'; readonly who: Visitor }
  | { readonly is: 'tilo'; readonly doze: number }
  | { readonly is: 'gag'; readonly nr: number };

export function artOf(picture: Picture): Art {
  switch (picture.is) {
    case 'thing':
      return thingArt(picture.thing);
    case 'visitor':
      return VISITOR_ART[picture.who];
    case 'tilo':
      return tiloArt(picture.doze);
    default:
      return GAGS[picture.nr % GAGS.length]!;
  }
}

/** One small drawing of the Calendar House, in whatever size its box has. */
@Component({
  selector: 'app-calendar-picture',
  template: `<svg viewBox="-2 -4 68 70" aria-hidden="true">
    @for (part of art(); track $index) {
      <path
        [attr.d]="part.d"
        [attr.fill]="part.fill ?? 'none'"
        [attr.fill-rule]="part.hole ? 'evenodd' : null"
        [attr.stroke]="part.line"
        [attr.stroke-width]="part.width"
      />
    }
  </svg>`,
  styles: `
    :host {
      display: block;
      aspect-ratio: 1;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class CalendarPicture {
  readonly picture = input.required<Picture>();
  protected readonly art = computed(() => artOf(this.picture()));
}
