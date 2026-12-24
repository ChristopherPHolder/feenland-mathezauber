import { Component, computed, input } from '@angular/core';
import { LINE_PIECES } from './express-scores';

/**
 * What stands beside the track on each piece, drawn on 48 × 44 with the grass at 35. Each shape is
 * `[fill, path]`; the pieces come in this order, from the little station to the big one.
 */
const PIECES: readonly (readonly (readonly [string, string])[])[] = [
  // Little station
  [
    ['#fff1d6', 'M12 35V20h24v15z'],
    ['#c8372d', 'M8 21L24 9l16 12z'],
    ['#2f6fc4', 'M21 35v-9h6v9z'],
    ['#fff', 'M24 12.5a3 3 0 1 0 .01 0z'],
  ],
  // Birch wood
  [
    ['#f4f1ea', 'M10 35V20h3v15zM23 35V14h3v21zM36 35V21h3v14z'],
    ['#7cc05a', 'M11.5 8a7 8 0 1 0 .01 0zM37.5 9a7 8 0 1 0 .01 0z'],
    ['#96d06a', 'M24.5 2a8 9 0 1 0 .01 0z'],
    ['#4a3a34', 'M23 22h1.8v1.2H23zM24.4 27h1.6v1.2h-1.6zM10 26h1.6v1.2H10zM37.4 28H39v1.2h-1.6z'],
  ],
  // Duck pond
  [
    ['#6fc3e8', 'M6 31q18-9 36 0q-3 6-18 6T6 31z'],
    ['#ffd84a', 'M20 26a4 4 0 1 1 5 3q4-1 5 1q-3 4-8 3q-5-2-2-7z'],
    ['#ff8a1f', 'M20 25l-4 1l4 1.5z'],
    ['#4f9a3e', 'M38 30V16h1.5v14zM42 31V20h1.5v11z'],
  ],
  // Stone bridge
  [
    ['#6fc3e8', 'M0 38h48v6H0z'],
    ['#b8a48c', 'M0 30h48v10h-5a8 8 0 0 0-16 0h-6a8 8 0 0 0-16 0H0z'],
    ['#d6c4aa', 'M0 27h48v4H0z'],
  ],
  // Windmill
  [
    ['#fff6e0', 'M18 35l3-18h8l3 18z'],
    ['#8a5530', 'M20 18q5-8 10 0z'],
    [
      '#c8372d',
      'M24 17L10 9l2-3l13 9zM26 17l8-14l3 2l-9 13zM26 18l14 8l-2 3l-13-9zM24 18l-8 14l-3-2l9-13z',
    ],
  ],
  // Farm
  [
    ['#c8372d', 'M12 35V21l8-8l8 8v14z'],
    ['#fff6e0', 'M16 35v-9h8v9z'],
    ['#d9d4c8', 'M31 35V17a5 5 0 0 1 10 0v18z'],
    ['#8fa0ad', 'M31 17a5 5 0 0 1 10 0z'],
  ],
  // Sunflowers
  [
    ['#4f9a3e', 'M9 35V20h2v15zM23 35V15h2v20zM37 35V21h2v14z'],
    ['#ffcb3d', 'M10 12a6 6 0 1 0 .01 0zM24 6a7 7 0 1 0 .01 0zM38 13a6 6 0 1 0 .01 0z'],
    ['#7a4a22', 'M10 15a3 3 0 1 0 .01 0zM24 9.5a3.5 3.5 0 1 0 .01 0zM38 16a3 3 0 1 0 .01 0z'],
  ],
  // Tunnel
  [
    ['#5fae5a', 'M0 37Q4 8 24 7t24 30z'],
    ['#b8a48c', 'M12 37V29a12 12 0 0 1 24 0v8z'],
    ['#33262b', 'M15.5 37v-8a8.5 8.5 0 0 1 17 0v8z'],
  ],
  // Mountain hut
  [
    ['#9fb3c4', 'M0 35L14 10l10 14l6-8l18 19z'],
    ['#fff', 'M9.5 18L14 10l5.5 7.7l-4-1.2l-2.5 2z'],
    ['#8a5530', 'M20 35V26h14v9z'],
    ['#c8372d', 'M17 27l10-8l10 8z'],
  ],
  // Waterfall
  [
    ['#7f8f98', 'M6 35V10h36v25z'],
    ['#66757d', 'M6 10l5-5h26l5 5z'],
    ['#8fd8f5', 'M18 6h12v30H18z'],
    ['#e6f8ff', 'M20 8h2v24h-2zM26 8h2v26h-2zM12 38q12-8 24 0z'],
  ],
  // Village
  [
    ['#fff1d6', 'M4 35V25h12v10zM18 35V22h13v13zM33 35V26h11v9z'],
    ['#c8372d', 'M2 26l8-8l8 8z'],
    ['#2f6fc4', 'M16 23l8.5-9l8.5 9z'],
    ['#d99a00', 'M31 27l7.5-7l7.5 7z'],
    ['#7a4a22', 'M8 35v-5h4v5zM22.5 35v-6h4v6zM37 35v-5h3.5v5z'],
  ],
  // Orchard
  [
    ['#8a5530', 'M12 35V22h3v13zM33 35V22h3v13z'],
    ['#4f9a3e', 'M13.5 7a10 9.5 0 1 0 .01 0zM34.5 7a10 9.5 0 1 0 .01 0z'],
    [
      '#e0394a',
      'M9 13a2 2 0 1 0 .01 0zM17 16a2 2 0 1 0 .01 0zM13 20a2 2 0 1 0 .01 0zM31 12a2 2 0 1 0 .01 0zM38 15a2 2 0 1 0 .01 0zM33 20a2 2 0 1 0 .01 0z',
    ],
  ],
  // Castle
  [
    ['#c9c2d6', 'M8 35V14h8v7h16v-7h8v21z'],
    ['#7a4fc4', 'M6 15l6-11l6 11zM30 15l6-11l6 11z'],
    ['#5a4632', 'M20 35v-6a4 4 0 0 1 8 0v6z'],
    ['#ffcb3d', 'M11 19h2v4h-2zM35 19h2v4h-2z'],
  ],
  // Viaduct
  [
    ['#5fae5a', 'M0 44Q24 34 48 44z'],
    [
      '#c98a6a',
      'M0 22h48v22h-4V34a5 5 0 0 0-10 0v10h-5V34a5 5 0 0 0-10 0v10h-5V34a5 5 0 0 0-10 0v10H0z',
    ],
    ['#e3ae8e', 'M0 19h48v4H0z'],
  ],
  // Campsite
  [
    ['#ff8a1f', 'M4 35L15 14l11 21z'],
    ['#5a2a10', 'M12 35l3-11l3 11z'],
    ['#2f8f5b', 'M26 35l9-16l9 16z'],
    ['#17462c', 'M32.5 35l2.5-8l2.5 8z'],
    ['#ffcb3d', 'M36 8a4 4 0 1 0 5 5a5 5 0 0 1-5-5z'],
  ],
  // Beehives
  [
    ['#e6a92c', 'M6 35q-2-16 8-17q10 1 8 17zM27 35q-2-14 7-15q9 1 7 15z'],
    ['#b57a10', 'M6 29h16v2H6zM8 23h12v2H8zM27 30h14v2H27zM29 25h10v1.8H29z'],
    ['#33262b', 'M12 35a2 2.5 0 0 1 4 0zM32 35a2 2.5 0 0 1 4 0zM22 10a3 2 0 1 0 .01 0z'],
    ['#ffcb3d', 'M21 10h1.6v4H21z'],
  ],
  // Balloon
  [
    ['#e0394a', 'M24 2a12 13 0 0 1 12 13q0 6-9 13h-6q-9-7-9-13A12 13 0 0 1 24 2z'],
    ['#ffcb3d', 'M24 2q6 6 5 14q0 7-3 12h-4q-3-5-3-12q-1-8 5-14z'],
    ['#8a5530', 'M20.5 31h7v5h-7z'],
  ],
  // Snowy peak
  [
    ['#7f93a8', 'M2 36L22 4l22 32z'],
    ['#ffffff', 'M13 18.4L22 4l10.5 15.3l-5-2l-4 4l-4-4.5z'],
    ['#3f7a4a', 'M36 36l4-12l4 12zM30 36l3-9l3 9z'],
  ],
  // Playground
  [
    ['#2f6fc4', 'M8 35L15 13h2.5L10.5 35zM30 35L23 13h2.5L32.5 35zM14 12h12v2.5H14z'],
    ['#8a5530', 'M17 14.5h1v13h-1zM22 14.5h1v13h-1zM15.5 27h9v2h-9z'],
    ['#ff8a1f', 'M35 35V20h2.5l7 15h-3l-4-9v9z'],
  ],
  // Lighthouse
  [
    ['#7f8f98', 'M10 36q14-8 28 0z'],
    ['#fff6f0', 'M19 33l2-20h6l2 20z'],
    ['#d3283a', 'M20.4 19h7.2l.5 5h-8.2zM19.4 29h9.2l.4 4h-10z'],
    ['#ffcb3d', 'M21 8h6v5h-6zM28 9l14-4v10l-14-4z'],
    ['#33262b', 'M20 8l4-5l4 5z'],
  ],
  // Beach
  [
    ['#6fc3e8', 'M0 26h48v10H0z'],
    ['#f3dca6', 'M0 36q14-10 48-3v5H0z'],
    ['#d3283a', 'M12 17q10-12 22 0z'],
    ['#fff6e0', 'M18.5 13.5q4.5-4 9 0l-1 3.5h-7z'],
    ['#8a5530', 'M22 16h1.8v17H22z'],
  ],
  // Harbour
  [
    ['#6fc3e8', 'M0 30h48v8H0z'],
    ['#c8372d', 'M8 27h30l-5 8H13z'],
    ['#fff6e0', 'M22 25V6l12 19zM20 25V11l-9 14z'],
    ['#8a5530', 'M20.5 5h1.5v22h-1.5z'],
  ],
  // Big wheel
  [
    ['#8fa0ad', 'M14 36l9-20h2l9 20h-3l-7-16l-7 16z'],
    ['#e0368a', 'M24 3a14 14 0 1 0 .01 0zM24 6a11 11 0 1 1-.01 0z'],
    [
      '#ffcb3d',
      'M24 2a3 3 0 1 0 .01 0zM24 28a3 3 0 1 0 .01 0zM11 15a3 3 0 1 0 .01 0zM37 15a3 3 0 1 0 .01 0z',
    ],
    ['#2f6fc4', 'M24 14.5a2.6 2.6 0 1 0 .01 0z'],
  ],
  // Grand station
  [
    ['#e9d3a8', 'M3 35V18h42v17z'],
    ['#2f8f7a', 'M3 18Q24-4 45 18z'],
    ['#fff', 'M24 9a4.5 4.5 0 1 0 .01 0z'],
    ['#33262b', 'M23.5 10.5h1.2v3.5h2.5v1h-3.7z'],
    [
      '#7a4a22',
      'M7 35v-8a3 3 0 0 1 6 0v8zM17 35v-8a3 3 0 0 1 6 0v8zM26 35v-8a3 3 0 0 1 6 0v8zM35 35v-8a3 3 0 0 1 6 0v8z',
    ],
  ],
];

/** The child's own railway line, piece by piece; what is not built yet is only pegged out. */
@Component({
  selector: 'app-express-line',
  template: `<ol aria-hidden="true">
    @for (piece of pieces(); track piece.nr) {
      <li [class.is-built]="piece.built" [class.is-fresh]="piece.fresh" [style.--i]="piece.order">
        <svg viewBox="0 0 48 44">
          @if (piece.built) {
            <rect class="sky" width="48" height="36" />
            <rect class="grass" y="34" width="48" height="10" />
            @for (shape of piece.art; track $index) {
              <path [attr.fill]="shape[0]" [attr.d]="shape[1]" />
            }
            <path class="sleepers" d="M0 40.5H48" />
            <path class="rails" d="M0 39H48M0 42H48" />
          } @else {
            <path class="pegs" d="M0 40.5H48" />
          }
        </svg>
      </li>
    }
  </ol>`,
  styles: `
    :host {
      display: block;
      container-type: inline-size;
    }
    ol {
      display: grid;
      grid-template-columns: repeat(12, minmax(0, 1fr));
      gap: 5px 0;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      overflow: hidden;
      background: #fffaf0;
    }
    svg {
      display: block;
      width: 100%;
    }
    .sky {
      fill: #d3ecf8;
    }
    .grass {
      fill: #8fcf6e;
    }
    .sleepers {
      stroke: #8a5f42;
      stroke-width: 5;
      stroke-dasharray: 2.5 3.5;
    }
    .rails {
      stroke: #5b5560;
      stroke-width: 1.1;
    }
    .pegs {
      stroke: #c9b38c;
      stroke-width: 2;
      stroke-dasharray: 4 4;
    }
    @container (max-width: 460px) {
      ol {
        grid-template-columns: repeat(8, minmax(0, 1fr));
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      .is-fresh {
        animation: build 0.6s cubic-bezier(0.3, 1.5, 0.5, 1) both;
        animation-delay: calc(0.5s + var(--i) * 0.45s);
      }
    }
    :host-context(.calm-motion) .is-fresh {
      animation: none;
    }
    @keyframes build {
      from {
        scale: 0;
        rotate: -12deg;
      }
    }
  `,
})
export class ExpressLine {
  readonly built = input.required<number>();
  /** Pieces that have just been won: they pop into place. */
  readonly fresh = input<readonly number[]>([]);
  protected readonly pieces = computed(() =>
    Array.from({ length: LINE_PIECES }, (_, nr) => ({
      nr,
      art: PIECES[nr]!,
      built: nr < this.built(),
      fresh: this.fresh().includes(nr),
      order: Math.max(0, this.fresh().indexOf(nr)),
    })),
  );
}
