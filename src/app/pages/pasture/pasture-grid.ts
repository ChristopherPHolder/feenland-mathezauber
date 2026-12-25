import { Component, computed, ElementRef, inject, input, output, signal } from '@angular/core';
import { LocaleService } from '../../core/locale';
import {
  cellBox,
  cellsBox,
  cellUnder,
  edgeSpot,
  edgeUnder,
  layoutFor,
  type Rect,
} from './pasture-layout';
import { pastureText } from './pasture-messages';
import {
  colOf,
  fenceOf,
  placeOfEdge,
  rowOf,
  walkOrder,
  type Cells,
  type Edges,
  type Grid,
} from './pasture-shapes';
import { PastureWords } from './pasture-words';

/** Something to tap: a tile, a row of tiles or a side for a piece of fence. */
interface Target extends Rect {
  /** The cell, the row or the edge. */
  readonly id: number;
  readonly label: string;
  readonly on: boolean;
}
/** `on`: it is to lie or stand there afterwards. */
export interface Stroke {
  readonly id: number;
  readonly on: boolean;
}
/** A tap by finger or mouse is also a click; that click comes at most this much later. */
const CLICK_AFTER = 700;

/**
 * The plot under the child's finger, over the 3D scene and the flat one alike. A tap lays a tile
 * or picks it up; a finger drawn over the ground goes on with what it did first. With the keyboard
 * the arrow keys walk over the plot and Enter or Space does the same as a tap.
 */
@Component({
  selector: 'app-pasture-grid',
  template: `<div
    class="plot"
    role="group"
    [attr.aria-label]="t('plotLabel')"
    (pointerdown)="down($event)"
    (pointermove)="move($event)"
    (pointerup)="up($event)"
    (pointercancel)="up($event)"
    (keydown)="key($event)"
  >
    @for (target of targets(); track target.id; let index = $index) {
      <button
        type="button"
        [class]="mode()"
        [class.on]="target.on"
        [attr.data-id]="target.id"
        [attr.aria-label]="target.label"
        [attr.aria-pressed]="target.on"
        [attr.tabindex]="index === current() ? 0 : -1"
        [disabled]="disabled()"
        [style.left.px]="target.x"
        [style.top.px]="target.y"
        [style.width.px]="target.width"
        [style.height.px]="target.height"
        (focus)="focused.set(index)"
        (click)="click($event, target)"
      ></button>
    }
  </div>`,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      z-index: 2;
    }
    .plot {
      position: absolute;
      inset: 0;
      touch-action: none;
    }
    button {
      position: absolute;
      padding: 0;
      border: 0;
      border-radius: 14px;
      background: transparent;
      cursor: pointer;
      touch-action: none;
    }
    button.edge {
      border-radius: 50%;
    }
    button[disabled] {
      cursor: default;
    }
    button:focus-visible {
      outline: 4px solid #fff;
      outline-offset: -4px;
      box-shadow: 0 0 0 4px var(--focus);
      z-index: 1;
    }
    @media (hover: hover) {
      button:hover:not([disabled]) {
        background: #ffffff3d;
        box-shadow: inset 0 0 0 3px #ffffffb0;
      }
    }
  `,
})
export class PastureGrid {
  private readonly i = inject(LocaleService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly mode = input.required<'cell' | 'row' | 'edge'>();
  readonly grid = input.required<Grid>();
  /** Where grass can lie; for a fence, the tiles it goes round. */
  readonly plot = input.required<Cells>();
  readonly laid = input<Cells>([]);
  readonly fence = input<Edges>([]);
  readonly disabled = input(false);
  readonly width = input(0);
  readonly height = input(0);
  /** The time track lies across the top. */
  readonly timed = input(false);
  /** One tile, row or piece changes. */
  readonly stroke = output<Stroke>();

  private readonly at = computed(() =>
    layoutFor(this.width(), this.height(), this.grid(), this.timed()),
  );
  private readonly words = computed(() => new PastureWords(this.i.locale()));
  private readonly edges = computed(() =>
    walkOrder(this.grid(), fenceOf(this.grid(), this.plot())),
  );

  protected readonly targets = computed<readonly Target[]>(() => {
    const at = this.at();
    const grid = this.grid();
    const words = this.words();
    switch (this.mode()) {
      case 'cell':
        return this.plot().map((cell) => ({
          id: cell,
          ...cellBox(at, cell),
          label: words.cell(grid, cell),
          on: this.laid().includes(cell),
        }));
      case 'row':
        return Array.from({ length: grid.rows }, (_, row) => {
          const cells = this.plot().filter((cell) => rowOf(grid, cell) === row);
          return {
            id: row,
            ...cellsBox(at, cells),
            label: words.row(row),
            on: cells.every((cell) => this.laid().includes(cell)),
          };
        });
      case 'edge': {
        const size = Math.max(44, at.scale * 0.6);
        return this.edges().map((edge) => {
          const { x, y } = edgeSpot(at, edge);
          return {
            id: edge,
            x: x - size / 2,
            y: y - size / 2,
            width: size,
            height: size,
            label: words.side(grid, this.plot(), edge),
            on: this.fence().includes(edge),
          };
        });
      }
    }
  });
  protected readonly focused = signal(0);
  protected readonly current = computed(() => Math.min(this.focused(), this.targets().length - 1));

  protected t(key: 'plotLabel') {
    return pastureText(this.i.locale(), key);
  }

  // ---- Finger and mouse ------------------------------------------------------------------------------

  /** What the finger does since it came down: the same for everything it is drawn over. */
  private painting: {
    readonly pointer: number;
    readonly on: boolean;
    readonly seen: Set<number>;
  } | null = null;
  private pointed = -Infinity;

  private under(event: PointerEvent): Target | undefined {
    const box = this.host.nativeElement.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const at = this.at();
    let id: number | null;
    if (this.mode() === 'edge') id = edgeUnder(at, x, y, this.edges());
    else {
      const cell = cellUnder(at, x, y);
      id = cell === null || this.mode() === 'cell' ? cell : rowOf(this.grid(), cell);
    }
    return this.targets().find((target) => target.id === id);
  }
  protected down(event: PointerEvent) {
    if (this.disabled() || event.button > 0 || this.painting) return;
    this.pointed = event.timeStamp;
    const target = this.under(event);
    if (!target) return;
    this.host.nativeElement.querySelector('.plot')?.setPointerCapture?.(event.pointerId);
    this.painting = { pointer: event.pointerId, on: !target.on, seen: new Set([target.id]) };
    this.focused.set(this.targets().indexOf(target));
    this.stroke.emit({ id: target.id, on: !target.on });
  }
  protected move(event: PointerEvent) {
    const { painting } = this;
    if (!painting || painting.pointer !== event.pointerId || this.disabled()) return;
    const target = this.under(event);
    if (!target || painting.seen.has(target.id)) return;
    painting.seen.add(target.id);
    if (target.on !== painting.on) this.stroke.emit({ id: target.id, on: painting.on });
  }
  protected up(event: PointerEvent) {
    if (this.painting?.pointer !== event.pointerId) return;
    this.painting = null;
    this.pointed = event.timeStamp;
  }

  // ---- Keyboard and screen reader ----------------------------------------------------------------------

  /** Enter, Space or a screen reader. The click that follows a finger has been dealt with already. */
  protected click(event: MouseEvent, target: Target) {
    if (event.detail > 0 && event.timeStamp - this.pointed < CLICK_AFTER) return;
    this.stroke.emit({ id: target.id, on: !target.on });
  }
  protected key(event: KeyboardEvent) {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
      event.key
    ];
    if (!step) return;
    event.preventDefault();
    const next = this.neighbour(step[0], step[1]);
    if (next < 0) return;
    this.focused.set(next);
    this.host.nativeElement.querySelectorAll('button')[next]?.focus({ preventScroll: true });
  }
  /** The nearest target that way, straight ahead first. */
  private neighbour(dx: number, dz: number): number {
    const places = this.targets().map(({ id }) => this.placeOf(id));
    const here = places[this.current()];
    let best = -1;
    let least = Infinity;
    places.forEach(({ x, z }, index) => {
      const ahead = (x - here.x) * dx + (z - here.z) * dz;
      if (ahead < 0.3) return;
      const aside = Math.abs((x - here.x) * dz) + Math.abs((z - here.z) * dx);
      const far = ahead + aside * 2.5;
      if (far < least) {
        least = far;
        best = index;
      }
    });
    return best;
  }
  private placeOf(id: number): { x: number; z: number } {
    const grid = this.grid();
    if (this.mode() === 'edge') return placeOfEdge(grid, id);
    if (this.mode() === 'row') return { x: 0, z: id };
    return { x: colOf(grid, id), z: rowOf(grid, id) };
  }
}
