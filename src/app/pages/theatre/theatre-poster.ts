import { Component, computed, input } from '@angular/core';
import { PUPPET_LOOKS, puppetArt } from './theatre-art';
import { PUPPETS, type PuppetKind } from './theatre-plays';

/** The grounds the posters are printed on, one after the other. */
const GROUNDS = ['#ffd98a', '#bfe3ee', '#f8c4d4', '#cfe8b4', '#d9c8ff'] as const;

/** The puppet that stars on a level's poster. */
export const posterStar = (stage: number): PuppetKind => PUPPETS[(stage - 1) % PUPPETS.length]!;

/**
 * A level's poster on the foyer wall: one of the troupe on a bright ground. An empty place shows
 * only its nail and a faint outline; three stars give the poster its gold frame.
 */
@Component({
  selector: 'app-theatre-poster',
  template: `<svg viewBox="0 0 100 132" aria-hidden="true">
    @if (stars()) {
      <rect
        x="4"
        y="4"
        width="92"
        height="124"
        rx="7"
        [attr.fill]="ground()"
        [attr.stroke]="stars() === 3 ? '#e0a21a' : '#7a4a2a'"
        [attr.stroke-width]="stars() === 3 ? 8 : 4"
      />
      <circle cx="50" cy="56" r="35" fill="#ffffff90" />
      <g transform="translate(50 116) scale(0.5)">
        @for (shape of art(); track $index) {
          <path
            [attr.d]="shape.d"
            [attr.fill]="shape.fill"
            [attr.stroke]="shape.stroke"
            [attr.stroke-width]="shape.width"
            [attr.opacity]="shape.opacity"
          />
        }
      </g>
      @if (stars() === 3) {
        <path
          d="M50 0l4.6 9.4 10.4 1.5-7.5 7.3 1.8 10.3L50 23.6l-9.3 4.9 1.8-10.3-7.5-7.3 10.4-1.5z"
          fill="#ffd54a"
          stroke="#a86a00"
          stroke-width="2"
        />
      }
    } @else {
      <rect class="empty" x="6" y="6" width="88" height="120" rx="7" />
      <circle cx="50" cy="16" r="4" fill="#b9a27c" />
    }
  </svg>`,
  styles: `
    :host {
      display: block;
      width: 42px;
    }
    svg {
      display: block;
      width: 100%;
      height: auto;
      overflow: visible;
    }
    .empty {
      fill: #ffffff66;
      stroke: #b9a27c;
      stroke-width: 3;
      stroke-dasharray: 9 7;
    }
  `,
})
export class TheatrePoster {
  readonly stage = input.required<number>();
  readonly stars = input.required<number>();
  protected readonly art = computed(() => puppetArt(posterStar(this.stage())));
  protected readonly ground = computed(() => GROUNDS[(this.stage() - 1) % GROUNDS.length]);
}

/** A puppet's coat colour, for a dot beside its line in the programme. */
export const coatOf = (kind: PuppetKind): string => PUPPET_LOOKS[kind].coat;
