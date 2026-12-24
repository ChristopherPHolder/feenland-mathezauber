import { Component, input } from '@angular/core';

/** The suitcase drawn flat, for the demo film and the scene without 3D. Decorative. */
@Component({
  selector: 'app-suitcase-case-art',
  template: `<svg viewBox="0 0 200 150" aria-hidden="true">
    @if (open()) {
      <path class="edge" d="M30 84 40 12q1-6 8-6h104q7 0 8 6l10 72z" />
      <path class="lining" d="m40 80 8-62q1-4 5-4h94q4 0 5 4l8 62z" />
      <path class="strap" d="m74 14-4 66M126 14l4 66" />
      <path class="inside" d="M24 84h152v14H24z" />
    } @else {
      <path class="handle" d="M80 66v-9q0-7 7-7h26q7 0 7 7v9" />
      <path class="lid" d="M30 66h140q8 0 8 8v20H22V74q0-8 8-8z" />
    }
    <path class="base" d="M22 92h156v44q0 8-8 8H30q-8 0-8-8z" />
    <path class="seam" d="M30 100h140M30 137h140" />
    <path class="corner" d="M22 128v8q0 8 8 8h10q0-16-18-16zM178 128v8q0 8-8 8h-10q0-16 18-16z" />
    <path class="catch" d="M54 88h14v14H54zM132 88h14v14h-14z" />
  </svg>`,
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
    .base,
    .lid,
    .edge {
      fill: #b5652f;
      stroke: #6f3a17;
      stroke-width: 3;
      stroke-linejoin: round;
    }
    .lining {
      fill: #f7b8c9;
    }
    .strap {
      fill: none;
      stroke: #e58aa5;
      stroke-width: 5;
    }
    .inside {
      fill: #5e2f3b;
    }
    .seam {
      fill: none;
      stroke: #f0c48f;
      stroke-width: 1.6;
      stroke-dasharray: 5 4;
    }
    .corner,
    .catch {
      fill: #f1c04f;
      stroke: #8a5a00;
      stroke-width: 2;
    }
    .handle {
      fill: none;
      stroke: #6f3a17;
      stroke-width: 7;
    }
    :host(.is-golden) .base,
    :host(.is-golden) .lid,
    :host(.is-golden) .edge {
      fill: #ffce3a;
      stroke: #8a5a00;
    }
  `,
  host: { '[class.is-golden]': 'golden()' },
})
export class SuitcaseCaseArt {
  readonly open = input(true);
  readonly golden = input(false);
}
