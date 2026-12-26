import { Component, computed, input } from '@angular/core';
import { Bits } from '../../shared/bits/bits-art';
import { fixtureOf } from './museum-fixtures';
import type { MuseumFrame, Who } from './museum-frame';
import {
  carried,
  type Carry,
  giftPlace,
  type MuseumLayout,
  type Place,
  rolls,
} from './museum-layout';
import { LOOK } from './museum-look';
import { looksOf } from './museum-looks';
import { guardBits, TROLLEY } from './museum-people';
import { MuseumSkeleton } from './museum-skeleton';

/** A picture is four units high and stands on its place. */
const move = ({ x, y, size }: Place) =>
  `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(size / 4).toFixed(3)})`;

/** The hall without WebGL: the same things in the same places, drawn flat. */
@Component({
  selector: 'app-museum-scene',
  imports: [Bits, MuseumSkeleton],
  template: `
    @let at = layout();
    @let show = frame();
    <svg [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height" aria-hidden="true">
      <rect [attr.width]="at.width" [attr.height]="at.height" [attr.fill]="look.wall" />
      @for (one of windows(); track $index) {
        <g [attr.transform]="one">
          <path d="M-19 0V-34A19 20 0 0 1 19 -34V0z" [attr.fill]="look.trim" />
          <path class="sky" d="M-16 -2V-34A16 17 0 0 1 16 -34V-2z" [attr.fill]="sky()" />
          @if (day()) {
            <circle cx="-3" cy="-30" r="7" fill="#ffd23e" />
          } @else {
            <circle cx="5" cy="-38" r="5" fill="#fff6cf" />
            <circle cx="-8" cy="-28" r="1.2" fill="#fff6cf" />
            <circle cx="7" cy="-20" r="1.2" fill="#fff6cf" />
          }
          <path d="M0 -3V-52M-16 -20H16M-16 -35H16" [attr.stroke]="look.trim" stroke-width="2" />
        </g>
      }
      <rect
        [attr.y]="at.floor - 16"
        [attr.width]="at.width"
        [attr.height]="at.height"
        [attr.fill]="look.dark"
      />
      <rect
        [attr.y]="at.floor - 10"
        [attr.width]="at.width"
        height="34"
        [attr.fill]="look.carpet"
      />
      @if (show.mood !== 'party') {
        @for (one of plinths(); track $index) {
          <rect
            [attr.x]="one.x"
            [attr.y]="one.y"
            [attr.width]="one.w"
            [attr.height]="one.h"
            rx="4"
            [attr.fill]="look.plinth"
          />
          <rect
            [attr.x]="one.x - 3"
            [attr.y]="one.y"
            [attr.width]="one.w + 6"
            height="6"
            rx="2"
            [attr.fill]="look.cap"
          />
        }
        @if (fixture(); as one) {
          <g class="still" [style.transform]="one.at" [appBits]="one.bits"></g>
        }
        <g class="still" [style.transform]="guard()" [appBits]="keeper()"></g>
        @if (rolls()) {
          <g class="still" [style.transform]="trolley()" [appBits]="cart"></g>
        }
        @for (one of actors(); track one.key) {
          <g
            class="actor"
            [class.held]="one.held"
            [class.dim]="one.dim"
            [style.transform]="one.at"
            [appBits]="one.bits"
          ></g>
        }
      }
    </svg>
    @if (show.mood === 'party') {
      <app-museum-skeleton class="show" [found]="bones()" />
    }
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    :host {
      position: relative;
    }
    .show {
      position: absolute;
      inset: 14% 12% 4%;
    }
    .dim {
      opacity: 0.4;
    }
    @media (prefers-reduced-motion: no-preference) {
      .actor:not(.held),
      :host(.in-film) .actor {
        transition: transform 0.45s ease-in-out;
      }
      .sky {
        transition: fill 0.8s;
      }
    }
    :host-context(.calm-motion) .actor {
      transition: none;
    }
  `,
})
export class MuseumScene {
  readonly layout = input.required<MuseumLayout>();
  readonly frame = input.required<MuseumFrame>();
  readonly carry = input<Carry | null>(null);
  readonly bones = input<readonly string[]>([]);
  protected readonly look = LOOK;
  protected readonly cart = TROLLEY;

  protected readonly day = computed(() => this.frame().late || this.frame().mood === 'party');
  protected readonly sky = computed(() => (this.day() ? LOOK.day : LOOK.night));
  protected readonly keeper = computed(() =>
    guardBits(this.frame().late && this.frame().mood === 'play' ? 'worried' : 'glad'),
  );
  protected readonly guard = computed(() => move(this.layout().guard));
  protected readonly trolley = computed(() => move(this.layout().guest));
  protected readonly rolls = computed(() => rolls(this.frame().kind));
  protected readonly windows = computed(() => {
    const { width, floor } = this.layout();
    const size = Math.min(4.2, Math.max(1.6, (floor - 30) / 75));
    const count = Math.max(2, Math.round(width / (size * 62)));
    return Array.from({ length: count }, (_, n) => {
      const x = ((n + 0.5) / count) * width;
      return `translate(${x} ${Math.max(size * 58, floor * 0.6)}) scale(${size})`;
    });
  });
  protected readonly plinths = computed(() => {
    const { slots, shelved, plinth, broad, fields } = this.layout();
    if (!broad) return [];
    return slots.map(({ x, y, size }, n) => {
      const w = size * 0.96 * broad + (fields.length ? size * 0.05 : 0);
      return { x: x - w / 2, y, w, h: shelved[n] ? 9 : plinth };
    });
  });
  protected readonly fixture = computed(() => {
    const one = fixtureOf(this.layout());
    return one && { at: move(one.place), bits: one.bits() };
  });
  protected readonly actors = computed(() => {
    const at = this.layout();
    const { slots, guest, number } = this.frame();
    const carry = this.carry();
    const one = (key: string, who: Who, place: Place, dim = false, wrapped = false) => {
      const held = carry?.key === key;
      const goal = held ? carried(place, carry, 'chest' in who) : place;
      return { key, bits: looksOf(who, wrapped).bits, at: move(goal), held, dim };
    };
    const all = slots.flatMap((slot, n) => {
      const place = at.slots[n]!;
      const up = slot.picked ? place.size * 0.16 : 0;
      return [
        ...('free' in slot.who ? [] : [one(slot.key, slot.who, { ...place, y: place.y - up }, slot.struck)]), // prettier-ignore
        ...slot.gifts.map((thing, k) =>
          one(`${number} ${thing}`, { thing }, giftPlace(at, n, k, slot.gifts.length)),
        ),
      ];
    });
    return guest ? [...all, one(guest.key, guest.who, at.guest, false, guest.wrapped)] : all;
  });
}
