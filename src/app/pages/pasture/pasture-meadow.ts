import { Component, computed, input } from '@angular/core';
import { DragonFace } from '@feenland/ui';
import type { Dragon } from '../../core/dragons/dragons';
import { project, worldX, worldZ, type Layout } from './pasture-layout';
import { drawMeadow } from './pasture-scene';
import type { Meadow } from './pasture-scores';
import { colOf, rowOf } from './pasture-shapes';
import { funIn } from './pasture-tasks';

const WIDE = 120;
const HIGH = 96;

/** One finished meadow as a picture: grass, fence and the dragon that lives there. */
@Component({
  selector: 'app-pasture-meadow',
  imports: [DragonFace],
  template: `<svg [attr.viewBox]="view" aria-hidden="true">
      @for (shape of shapes(); track $index) {
        <path
          [attr.d]="shape.d"
          [attr.fill]="shape.fill"
          [attr.stroke]="shape.line"
          [attr.stroke-width]="shape.width"
          stroke-linejoin="round"
          stroke-linecap="round"
        />
      }
    </svg>
    <ui-dragon-face
      [colors]="who()"
      [form]="stage()"
      [style.left.%]="face().left"
      [style.top.%]="face().top"
      [style.width.%]="face().size"
    />`,
  styles: `
    :host {
      position: relative;
      display: block;
      aspect-ratio: 120 / 96;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    ui-dragon-face {
      position: absolute;
      aspect-ratio: 1;
      height: auto;
      translate: -50% -62%;
    }
  `,
})
export class PastureMeadow {
  readonly meadow = input.required<Meadow>();
  readonly who = input.required<Dragon>();
  readonly stage = input(0);

  protected readonly view = `0 0 ${WIDE} ${HIGH}`;
  private readonly at = computed<Layout>(() => {
    const { cols, rows } = this.meadow();
    return {
      width: WIDE,
      height: HIGH,
      grid: { cols, rows },
      wide: false,
      scale: Math.min((WIDE - 14) / cols, (HIGH - 26) / rows, 30),
      cx: WIDE / 2,
      cy: HIGH / 2 + 6,
      crest: 0,
      bubble: { x: 0, y: 0, width: 0, height: 0 },
      dragon: { x: 0, y: 0, size: 0 },
    };
  });
  protected readonly shapes = computed(() => {
    const at = this.at();
    const { cells, halves } = this.meadow();
    return drawMeadow(at, at.grid, cells, undefined, halves);
  });
  protected readonly face = computed(() => {
    const at = this.at();
    const { cells } = funIn(at.grid, this.meadow().cells);
    const cell = cells[Math.floor(cells.length / 2)];
    const spot = project(
      at,
      worldX(at.grid, colOf(at.grid, cell) + 0.5),
      0,
      worldZ(at.grid, rowOf(at.grid, cell) + 0.7),
    );
    return { left: (spot.x / WIDE) * 100, top: (spot.y / HIGH) * 100, size: 33 };
  });
}
