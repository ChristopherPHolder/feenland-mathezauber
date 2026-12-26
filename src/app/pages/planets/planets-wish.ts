import { Component, computed, input } from '@angular/core';
import { FactSign, PlanetArt } from './planets-art';
import { LOOKS } from './planets-looks';
import type { Wish } from './planets-sky';

/** The picture beside a wish of the rocket's list. */
@Component({
  selector: 'app-wish-sign',
  imports: [FactSign, PlanetArt],
  template: `
    @let one = wish();
    @switch (one.kind) {
      @case ('fact') {
        <app-fact-sign [fact]="one.fact" />
      }
      @case ('name') {
        <app-planet [body]="one.planet" />
      }
      @case ('nth') {
        <b class="count" [attr.data-n]="one.n"></b>
      }
      @case ('between') {
        <svg viewBox="0 0 32 32">
          <circle cx="4" cy="16" r="4" fill="#8d82d6" />
          <circle cx="28" cy="16" r="4" fill="#8d82d6" />
          <circle
            cx="16"
            cy="16"
            r="6"
            fill="none"
            stroke="#b3266b"
            stroke-width="2.500"
            stroke-dasharray="3.500 2.800"
          />
        </svg>
      }
      @case ('next') {
        <svg viewBox="0 0 32 32">
          <path d="M0 6A20 20 0 0 1 0 26z" fill="#ffb52e" />
          <path
            [attr.d]="one.way === 'out' ? 'M10 16h16M20 10l6 6-6 6' : 'M28 16H12M18 10l-6 6 6 6'"
            fill="none"
            stroke="#b3266b"
            stroke-width="3.500"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      }
      @case ('clues') {
        <!-- Above: bigger or smaller than this one. Below: on which side of that one. -->
        <svg viewBox="0 0 40 40">
          <circle
            cx="11"
            cy="10"
            [attr.r]="one.size === 'bigger' ? 9 : 4"
            fill="#fff"
            stroke="#b3266b"
            stroke-width="2.500"
          />
          <circle
            cx="31"
            cy="10"
            [attr.r]="one.size === 'bigger' ? 5 : 8.5"
            [attr.fill]="colors().than"
            stroke="#46407a"
            stroke-width="1.500"
          />
          <path d="M0 21A9.500 9.500 0 0 1 0 40z" fill="#ffb52e" />
          <circle
            [attr.cx]="one.way === 'in' ? 33 : 19"
            cy="30.500"
            r="6"
            [attr.fill]="colors().of"
            stroke="#46407a"
            stroke-width="1.500"
          />
          <path
            [attr.d]="
              one.way === 'in'
                ? 'M25 30.500H14M19 25l-5 5.500 5 5.500'
                : 'M28 30.500h10M33 25l5 5.500-5 5.500'
            "
            fill="none"
            stroke="#b3266b"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      }
    }
  `,
  styles: `
    :host {
      display: grid;
      place-items: center;
      width: 100%;
    }
    svg,
    app-fact-sign,
    app-planet {
      display: block;
      width: 100%;
    }
    .count {
      display: grid;
      place-items: center;
      width: 94%;
      aspect-ratio: 1;
      border-radius: 50%;
      background: #b3266b;
      color: #fff;
      font-size: var(--count, 19px);
    }
    .count::before {
      content: attr(data-n);
    }
  `,
})
export class WishSign {
  readonly wish = input.required<Wish>();
  protected readonly colors = computed(() => {
    const wish = this.wish();
    return wish.kind === 'clues'
      ? { than: LOOKS[wish.than].base, of: LOOKS[wish.of].base }
      : { than: '', of: '' };
  });
}
