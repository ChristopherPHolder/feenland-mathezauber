import { Component, computed, input } from '@angular/core';
import { knotColor, woolsOf, type DesignId } from './carpet-designs';

const STRIPS = 15;
const KNOTS = 9;
const SIZE = 4;

/** One carpet with its pattern and fringes, for the collection and the end of a round. */
@Component({
  selector: 'app-carpet-picture',
  template: `<svg viewBox="-6 -3 72 42" aria-hidden="true">
    @for (y of fringes; track y) {
      <path
        [attr.d]="'M-4 ' + y + 'h4M60 ' + y + 'h4'"
        [attr.stroke]="edge()"
        stroke-width="2"
        stroke-linecap="round"
      />
    }
    @for (run of runs(); track $index) {
      <rect
        [attr.x]="run.x"
        [attr.y]="run.y"
        [attr.width]="run.width"
        height="4.100"
        [attr.fill]="run.fill"
      />
    }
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
export class CarpetPicture {
  readonly design = input.required<DesignId>();
  protected readonly fringes = Array.from({ length: KNOTS }, (_, r) => (r + 0.5) * SIZE);
  protected readonly edge = computed(() => woolsOf(this.design())[2]!);
  /** Knots of one colour beside each other share a square. */
  protected readonly runs = computed(() => {
    const id = this.design();
    const runs: { x: number; y: number; width: number; fill: string }[] = [];
    for (let r = 0; r < KNOTS; r++)
      for (let c = 0; c < STRIPS; c++) {
        const fill = knotColor(id, c, r, STRIPS, KNOTS);
        const last = runs.at(-1);
        if (c && last?.fill === fill) runs[runs.length - 1] = { ...last, width: last.width + SIZE };
        else runs.push({ x: c * SIZE, y: r * SIZE, width: SIZE + 0.1, fill });
      }
    return runs;
  });
}
