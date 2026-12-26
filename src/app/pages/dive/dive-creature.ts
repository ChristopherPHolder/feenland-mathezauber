import { Component, computed, input } from '@angular/core';
import { creature, type CreatureId } from './dive-creatures';

/**
 * An animal of the deep as a drawing, looking to the left, in a box of 72 × 52 around its middle.
 * A group for the flat scene; `app-dive-picture` puts a frame around it.
 */
@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'g[appDiveCreature]',
  template: `
    @let c = one();
    @switch (c.family) {
      @case ('fish') {
        <svg:path d="M17 0L32-13Q28 0 32 13z" [attr.fill]="c.fin" />
        @if (c.with === 'spikes') {
          <svg:path
            d="M-23-9l-7-5M-17-13l-5-8M-8-16l-3-9M2-17v-9M12-14l4-8M19-9l7-6M-24 6l-8 3M-17 13l-6 7M-7 16l-3 8M4 16l1 9M14 13l5 7"
            [attr.stroke]="c.spot"
            stroke-width="3"
            stroke-linecap="round"
          />
        }
        @if (c.with === 'sword') {
          <svg:path d="M-18-5L-38-3L-19 2z" [attr.fill]="c.spot" />
        }
        <svg:path d="M-6-13Q4-24 13-11zM-4 13Q3 22 10 11z" [attr.fill]="c.fin" />
        <svg:ellipse rx="22" ry="14.500" [attr.fill]="c.body" />
        <svg:path d="M-20 6Q0 20 18 7Q0 12-20 6z" [attr.fill]="c.belly" />
        @if (c.with === 'stripes') {
          <svg:path
            d="M-8-13.500Q-3 0-8 13.500L-2 14.500Q3 0-2-14.500zM9-13Q12 0 9 13L13 11Q16 0 13-11z"
            [attr.fill]="c.spot"
          />
        }
        @if (c.with === 'lights') {
          @for (x of [-12, -5, 2, 9, 15]; track x) {
            <svg:circle [attr.cx]="x" [attr.cy]="7 - x * x * 0.012" r="2" [attr.fill]="c.spot" />
          }
        }
        @if (c.with === 'lamp') {
          <svg:path
            d="M-6-14Q-16-30-28-20"
            fill="none"
            [attr.stroke]="c.fin"
            stroke-width="2.500"
          />
          <svg:circle cx="-28" cy="-18" r="7" [attr.fill]="c.spot" opacity=".35" />
          <svg:circle cx="-28" cy="-18" r="3.600" [attr.fill]="c.spot" />
          <svg:path d="M-21 3Q-12 9-3 5L-5 1-8 6-11 1-14 6-17 1z" fill="#fff" />
        }
        @if (c.with === 'teeth') {
          <svg:path d="M-21 3Q-10 10 0 6L-3 2-6 7-9 2-12 7-15 2-18 6z" fill="#fff" />
          <svg:path
            d="M-2-4h16"
            [attr.stroke]="c.spot"
            stroke-width="2.500"
            stroke-dasharray="3 3"
          />
        }
        <svg:path d="M0 2Q10 0 9 9Q2 9 0 2z" [attr.fill]="c.fin" />
        @if (c.with === 'hammer') {
          <svg:rect x="-31" y="-17" width="11" height="32" rx="5" [attr.fill]="c.body" />
          <svg:rect x="-31" y="-17" width="4" height="32" rx="2" [attr.fill]="c.spot" />
          <svg:circle cx="-25" cy="-11" r="4.200" fill="#fff" />
          <svg:circle cx="-26" cy="-11" r="2.200" fill="#1d1a33" />
        } @else {
          <svg:circle cx="-13" cy="-4" r="4.600" fill="#fff" />
          <svg:circle cx="-14" cy="-4" r="2.400" fill="#1d1a33" />
        }
        @if (c.with !== 'lamp' && c.with !== 'teeth' && c.with !== 'hammer') {
          <svg:path d="M-19 4q3 3 6 1" fill="none" stroke="#1d1a33" stroke-width="1.600" />
        }
      }
      @case ('turtle') {
        <svg:path
          d="M-6 6Q-14 22-20 20Q-18 8-10 2zM10 6Q16 18 24 17Q20 8 14 2z"
          [attr.fill]="c.fin"
        />
        <svg:ellipse cx="-24" cy="-3" rx="9" ry="7.500" [attr.fill]="c.body" />
        <svg:path d="M-18 5Q-14-19 4-19T25 5z" [attr.fill]="c.spot" />
        <svg:path
          d="M-9-6L-3-14H9L15-6L9 3H-3zM-9-6H-17M15-6H22M-3-14L-6-17M9-14L12-17"
          fill="none"
          [attr.stroke]="c.belly"
          stroke-width="2.500"
        />
        <svg:path d="M-19 4H26Q20 10 3 10T-19 4z" [attr.fill]="c.belly" />
        <svg:circle cx="-26" cy="-5" r="2.200" fill="#1d1a33" />
        <svg:path d="M-31 0q3 2 6 0" fill="none" stroke="#1d1a33" stroke-width="1.500" />
      }
      @case ('seahorse') {
        <svg:path d="M9-8Q20-6 13 6z" [attr.fill]="c.fin" />
        <svg:path
          d="M-2-12Q12-10 9 4T2 16Q-2 24 5 23"
          fill="none"
          [attr.stroke]="c.body"
          stroke-width="9"
          stroke-linecap="round"
        />
        <svg:path d="M-3-6Q3 2-2 10" fill="none" [attr.stroke]="c.belly" stroke-width="4" />
        <svg:ellipse cx="-3" cy="-16" rx="8" ry="7" [attr.fill]="c.body" />
        <svg:rect x="-20" y="-16" width="13" height="5" rx="2.500" [attr.fill]="c.body" />
        <svg:path d="M-6-22L-4-27-1-23 2-27 4-21z" [attr.fill]="c.fin" />
        <svg:circle cx="-5" cy="-17" r="2.400" fill="#1d1a33" />
      }
      @case ('jelly') {
        <svg:path
          d="M-14 4Q-18 14-12 22M-6 5Q-9 16-4 25M3 5Q0 16 5 25M11 4Q9 14 14 22"
          fill="none"
          [attr.stroke]="c.fin"
          stroke-width="3"
          stroke-linecap="round"
        />
        <svg:path
          d="M-21 4Q-21-22 0-22T21 4Q17 9 13 4 9 9 4 4 0 9-4 4-9 9-13 4-17 9-21 4z"
          [attr.fill]="c.body"
        />
        <svg:path d="M-13-6Q-11-17-2-18" fill="none" [attr.stroke]="c.spot" stroke-width="3" />
        <svg:circle cx="-8" cy="-3" r="2.300" fill="#1d1a33" />
        <svg:circle cx="4" cy="-3" r="2.300" fill="#1d1a33" />
        <svg:path d="M-4 0q2 2 4 0" fill="none" stroke="#1d1a33" stroke-width="1.500" />
      }
      @case ('ray') {
        <svg:path d="M14 2Q28 6 34 18Q24 10 12 7z" [attr.fill]="c.fin" />
        <svg:path d="M-24 0Q-10-24 2-20Q8-12 18 2Q6 10-4 20Q-14 16-24 0z" [attr.fill]="c.body" />
        <svg:path d="M-24 0Q-10 4 4 4Q-4 12-6 17Q-16 13-24 0z" [attr.fill]="c.belly" />
        <svg:circle cx="0" cy="-10" r="2.500" [attr.fill]="c.spot" />
        <svg:circle cx="6" cy="-4" r="2" [attr.fill]="c.spot" />
        <svg:circle cx="-6" cy="-9" r="1.800" [attr.fill]="c.spot" />
        <svg:circle cx="-16" cy="-3" r="2.300" fill="#1d1a33" />
        <svg:path d="M-19 3q4 3 8 1" fill="none" stroke="#1d1a33" stroke-width="1.500" />
      }
      @case ('whale') {
        <svg:path d="M20 0Q28-4 34-13Q36-3 30 2Q35 8 34 13Q27 9 20 6z" [attr.fill]="c.fin" />
        @if (c.with === 'horn') {
          <svg:path d="M-22-6L-36-17L-24-2z" [attr.fill]="c.spot" />
        }
        <svg:path
          [attr.d]="
            c.with === 'brow'
              ? 'M-28-8Q-26-17-12-17Q14-17 25 2Q8 15-12 14Q-28 12-28-8z'
              : 'M-27 0Q-22-16-2-16Q16-15 26 2Q8 15-10 14Q-27 12-27 0z'
          "
          [attr.fill]="c.body"
        />
        <svg:path d="M-26 5Q-8 9 16 6Q4 15-10 14Q-24 12-26 5z" [attr.fill]="c.belly" />
        @if (c.with === undefined) {
          <svg:path d="M-24-3Q-34-1-33 3Q-28 5-22 4z" [attr.fill]="c.body" />
        }
        <svg:path d="M-2 8Q4 20 10 20Q10 12 6 7z" [attr.fill]="c.fin" />
        @if (c.with !== 'brow') {
          <svg:path d="M2-15Q8-25 13-23Q11-16 13-11z" [attr.fill]="c.fin" />
        }
        @if (c.with === 'moons') {
          <svg:path
            d="M-6-11a4 4 0 1 0 5 5 5 5 0 0 1-5-5zM9-8a3 3 0 1 0 4 4 4 4 0 0 1-4-4z"
            [attr.fill]="c.spot"
          />
          <svg:circle cx="4" cy="1" r="1.600" [attr.fill]="c.spot" />
          <svg:circle cx="17" cy="1" r="1.400" [attr.fill]="c.spot" />
        }
        @if (c.with === 'patch') {
          <svg:ellipse
            cx="-9"
            cy="-7"
            rx="6"
            ry="3.400"
            transform="rotate(14 -9 -7)"
            [attr.fill]="c.spot"
          />
          <svg:circle cx="-17" cy="-2" r="3.600" fill="#fff" />
        }
        <svg:circle cx="-17" cy="-2" r="2.400" fill="#1d1a33" />
        <svg:path d="M-25 4q5 2 9 0" fill="none" stroke="#1d1a33" stroke-width="1.500" />
      }
      @case ('squid') {
        @if (c.with === 'ears') {
          <svg:path
            d="M-15-8Q-31-18-29-5Q-25 1-15-1zM15-8Q31-18 29-5Q25 1 15-1z"
            [attr.fill]="c.fin"
          />
        } @else {
          <svg:path d="M0-26L-15-12H15z" [attr.fill]="c.fin" />
        }
        <svg:path
          d="M-13 5Q-19 15-14 22M-5 7Q-8 18-4 24M4 7Q2 18 6 24M12 5Q17 14 14 22"
          fill="none"
          [attr.stroke]="c.fin"
          stroke-width="4.500"
          stroke-linecap="round"
        />
        <svg:path
          [attr.d]="
            c.with === 'ears'
              ? 'M-17 3Q-18-19 0-19T17 3Q14 11 0 11T-17 3z'
              : 'M-14 4Q-14-14 0-24Q14-14 14 4Q12 11 0 11T-14 4z'
          "
          [attr.fill]="c.body"
        />
        <svg:circle cx="-7" cy="-1" r="4" fill="#fff" />
        <svg:circle cx="6" cy="-1" r="4" fill="#fff" />
        <svg:circle cx="-7.600" cy="-.500" r="2.200" fill="#1d1a33" />
        <svg:circle cx="5.400" cy="-.500" r="2.200" fill="#1d1a33" />
        <svg:path d="M-4 5q3 3 6 0" fill="none" stroke="#1d1a33" stroke-width="1.600" />
      }
      @case ('nautilus') {
        <svg:path
          d="M-12 4Q-24 2-28 8M-12 8Q-22 9-25 15M-10 12Q-17 15-18 21"
          fill="none"
          [attr.stroke]="c.belly"
          stroke-width="4"
          stroke-linecap="round"
        />
        <svg:circle cx="4" cy="-1" r="20" [attr.fill]="c.body" />
        <svg:path
          d="M4-1L10-20Q18-17 21-12zM4-1L23-6Q25 2 22 8zM4-1L17 14Q11 19 4 19zM4-1L-3-20Q3-22 6-21z"
          [attr.fill]="c.spot"
        />
        <svg:path d="M-15 6Q-12-8 0-4Q-2 10-8 15Q-14 13-15 6z" [attr.fill]="c.fin" />
        <svg:circle cx="-10" cy="5" r="4" fill="#fff" />
        <svg:circle cx="-10.600" cy="5.500" r="2.200" fill="#1d1a33" />
      }
      @case ('crab') {
        <svg:path
          d="M-14 6L-27 12-29 21M-11 9L-20 17-19 23M14 6L27 12 29 21M11 9L20 17 19 23M-14-3L-25-9M14-3L25-9"
          fill="none"
          [attr.stroke]="c.fin"
          stroke-width="3.500"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <svg:path
          d="M-24-8Q-36-12-31-24L-27-17-22-23Q-17-13-24-8zM24-8Q36-12 31-24L27-17 22-23Q17-13 24-8z"
          [attr.fill]="c.body"
        />
        <svg:ellipse cy="2" rx="18" ry="13" [attr.fill]="c.body" />
        <svg:path d="M-15 8Q0 16 15 8Q8 15 0 15T-15 8z" [attr.fill]="c.belly" />
        <svg:path d="M-6-9V-16M6-9V-16" [attr.stroke]="c.fin" stroke-width="2.500" />
        <svg:circle cx="-6" cy="-17" r="4" fill="#fff" />
        <svg:circle cx="6" cy="-17" r="4" fill="#fff" />
        <svg:circle cx="-6.600" cy="-16.500" r="2.100" fill="#1d1a33" />
        <svg:circle cx="5.400" cy="-16.500" r="2.100" fill="#1d1a33" />
        <svg:path d="M-4 5q4 3 8 0" fill="none" stroke="#1d1a33" stroke-width="1.600" />
      }
    }
  `,
})
export class DiveCreature {
  readonly appDiveCreature = input.required<CreatureId>();
  protected readonly one = computed(() => creature(this.appDiveCreature()));
}

/** One animal in its own porthole of water, for the logbook and the end of a round. */
@Component({
  selector: 'app-dive-picture',
  imports: [DiveCreature],
  template: `<svg viewBox="-38 -29 76 58" aria-hidden="true">
    <g [appDiveCreature]="creature()" />
  </svg>`,
  styles: `
    :host,
    svg {
      display: block;
    }
    svg {
      width: 100%;
      height: 100%;
    }
  `,
})
export class DivePicture {
  readonly creature = input.required<CreatureId>();
}
