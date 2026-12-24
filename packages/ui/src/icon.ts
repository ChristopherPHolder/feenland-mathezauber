import { Component, input } from '@angular/core';
/** The names of the line icons the design system draws. */
export type IconKind =
  | 'check'
  | 'star'
  | 'book'
  | 'cup'
  | 'gem'
  | 'gear'
  | 'arrow'
  | 'back'
  | 'lock'
  | 'home'
  | 'play'
  | 'grid'
  | 'egg'
  | 'globe'
  | 'sound'
  | 'plus'
  | 'minus'
  | 'list'
  | 'map'
  | 'swap';

/** A line icon in the current text colour, 1.6em square unless the caller sizes it. */
@Component({
  selector: 'ui-icon',
  template: `<svg
    viewBox="0 0 24 24"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path [attr.d]="paths[kind()]" />
  </svg>`,
  styles: `
    :host {
      display: inline-flex;
      fill: none;
      width: 1.6em;
      height: 1.6em;
      flex: none;
    }
    svg {
      width: 100%;
      height: 100%;
    }
  `,
})
export class Icon {
  readonly kind = input<IconKind>('star');
  protected readonly paths = {
    check: 'm5 12 4 4 10-10',
    star: 'm12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
    book: 'M12 5v16M3 3l9 2 9-2v16l-9 2-9-2z',
    cup: 'M7 3h10v7a5 5 0 0 1-10 0zM7 5H3v3a4 4 0 0 0 4 4m10-7h4v3a4 4 0 0 1-4 4m-5 3v6m-4 0h8',
    gem: 'm7 3-5 7 10 12 10-12-5-7zM2 10h20M7 3l5 19 5-19',
    gear: 'm9 3 .5-1h5L15 5l3 2 3 .5v5L19 14l-2 3-.5 3h-5L10 18l-3-2-3-.5v-5L6 9l2-3zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    arrow: 'm9 5 7 7-7 7',
    back: 'M20 12H4m7-7-7 7 7 7',
    lock: 'M6 10h12v11H6zM8 10V6a4 4 0 0 1 8 0v4',
    home: 'm3 11 9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
    play: 'M7 4v16l13-8z',
    grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    globe:
      'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9',
    sound: 'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6m2.5-8.5a7.5 7.5 0 0 1 0 11',
    plus: 'M12 5v14M5 12h14',
    minus: 'M5 12h14',
    list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
    map: 'm3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
    swap: 'M4 8h14m-4-4 4 4-4 4M20 16H6m4-4-4 4 4 4',
    egg: 'M12 2.5C8 2.5 4.5 9 4.5 14a7.5 7.5 0 0 0 15 0c0-5-3.5-11.5-7.5-11.5zM9 11.5l1.5 1.5 1.5-1.5 1.5 1.5 1.5-1.5',
  };
}
