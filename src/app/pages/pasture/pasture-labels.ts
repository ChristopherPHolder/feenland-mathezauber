import { Component, computed, input } from '@angular/core';
import { PastureIcon } from './pasture-icon';
import { cellsBox, layoutFor, project, worldX, worldZ } from './pasture-layout';
import { fenceLength, sidesOf } from './pasture-shapes';
import type { Task } from './pasture-tasks';

/**
 * The numbers over the hill: how long each side of a mown lawn is, and what two meadows are made of
 * once the child has chosen.
 */
@Component({
  selector: 'app-pasture-labels',
  imports: [PastureIcon],
  template: `@for (side of sides(); track $index) {
      <span
        class="side"
        [style.left.px]="side.x"
        [style.top.px]="side.y"
        [style.font-size.px]="side.size"
        >{{ side.text }}</span
      >
    }
    @for (tag of tags(); track $index) {
      <span class="tag" [style.left.px]="tag.x" [style.top.px]="tag.y">
        <app-pasture-icon kind="tile" />{{ tag.tiles }} <app-pasture-icon kind="fence" />{{
          tag.fence
        }}
      </span>
    }`,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      z-index: 1;
      pointer-events: none;
    }
    .side,
    .tag {
      position: absolute;
      translate: -50% -50%;
      font-weight: 700;
      line-height: 1.1;
      font-variant-numeric: tabular-nums;
      color: var(--ink);
    }
    .side {
      min-width: 1.35em;
      padding: 0.08em 0.24em;
      box-sizing: border-box;
      border-radius: 9px;
      background: #fff4d8;
      border: 2px solid #7a4b1e;
      text-align: center;
    }
    .tag {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 4px 9px;
      border-radius: var(--radius-pill);
      background: var(--paper);
      border: 2px solid #7a4b1e;
      font-size: 17px;
      white-space: nowrap;
    }
    .tag app-pasture-icon {
      width: 21px;
      height: 21px;
    }
    .tag app-pasture-icon:last-of-type {
      margin-left: 5px;
    }
  `,
  host: { 'aria-hidden': 'true' },
})
export class PastureLabels {
  readonly task = input.required<Task>();
  readonly solved = input(false);
  readonly width = input(0);
  readonly height = input(0);
  /** The time track lies across the top. */
  readonly timed = input(false);
  private readonly at = computed(() =>
    layoutFor(this.width(), this.height(), this.task().grid, this.timed()),
  );

  protected readonly sides = computed(() => {
    const task = this.task();
    if (task.kind !== 'count' || !task.signs) return [];
    const at = this.at();
    const size = Math.max(16, Math.min(30, at.scale * 0.36));
    // Beside the middle of its side, on the outside; it stays on the ground at the front.
    const off = Math.max(0.3, (size * 0.85) / at.scale);
    return sidesOf(task.grid, task.cells).map(({ x, z, out, length }) => {
      const p = project(
        at,
        worldX(task.grid, x) + out[0] * off,
        0,
        worldZ(task.grid, z) + out[1] * off,
      );
      return { x: p.x, y: p.y, size, text: `${length}` };
    });
  });
  protected readonly tags = computed(() => {
    const task = this.task();
    if (task.kind !== 'compare' || !this.solved()) return [];
    const at = this.at();
    return [task.left, task.right].map((cells) => {
      const box = cellsBox(at, cells);
      return {
        x: box.x + box.width / 2,
        y: Math.min(at.height - 20, box.y + box.height + Math.max(18, at.scale * 0.34)),
        tiles: cells.length,
        fence: fenceLength(task.grid, cells),
      };
    });
  });
}
