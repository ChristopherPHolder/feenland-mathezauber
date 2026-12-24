import { Component, computed, input } from '@angular/core';
import { type PartKind, reachOf, type ThingId } from './solid-shapes';
import type { Clue } from './solid-tasks';
import { lensAt, pathOf, type Placed, SHELF_TURN, strokesOf } from './solid-view';

/** A solid or flat shape as a small picture: in the crates, the gallery, the film and the HUD. */
@Component({
  selector: 'app-solid-icon',
  host: { 'aria-hidden': 'true', '[class.glow]': 'glow()' },
  template: `<svg viewBox="0 0 100 100">
    @for (stroke of strokes(); track $index) {
      <path [class]="stroke.kind" [attr.d]="stroke.d" />
    }
  </svg>`,
  styles: `
    :host {
      display: block;
      aspect-ratio: 1;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    path {
      fill: none;
      stroke: #2f4a8a;
      stroke-width: 3;
      stroke-linejoin: round;
      stroke-linecap: round;
    }
    .back {
      fill: #bfe0ff;
      stroke: none;
    }
    .front {
      fill: #d3ecffcc;
    }
    .curved {
      fill: #a9d6fb;
    }
    .flat {
      fill: #ffc9d8;
      stroke: #a12a55;
    }
    .hidden {
      stroke: #6d8fca;
      stroke-width: 1.8;
      stroke-dasharray: 4 4;
    }
    :host(.glow) .front,
    :host(.glow) .curved {
      fill: #ffe9a3;
    }
  `,
})
export class SolidIcon {
  readonly thing = input.required<ThingId>();
  readonly glow = input(false);
  protected readonly strokes = computed(() => {
    const id = this.thing();
    const at: Placed = { x: 50, y: 50, size: 44 / reachOf(id), ...SHELF_TURN };
    return strokesOf(lensAt({ x: 50, y: 50 }, 160), at, id).map(({ kind, points, closed }) => ({
      kind,
      d: pathOf(points, closed),
    }));
  });
}

/** Which kind of part is asked for: a little cube whose corners, edges or front face glow. */
@Component({
  selector: 'app-part-icon',
  host: { 'aria-hidden': 'true', '[attr.data-part]': 'part()' },
  template: `<svg viewBox="0 0 32 32">
    <path class="body" d="M4 11 11 4h17v17l-7 7H4z" />
    @if (part() === 'face') {
      <path class="face" d="M4 11h17v17H4z" />
    }
    <path class="edge" d="M4 11h17v17H4zM21 11l7-7M21 28l7-7M4 11l7-7h17v17" />
    @if (part() === 'corner') {
      @for (at of corners; track at.x + '-' + at.y) {
        <circle [attr.cx]="at.x" [attr.cy]="at.y" r="3.4" />
      }
    }
  </svg>`,
  styles: `
    :host {
      display: block;
      width: 32px;
      aspect-ratio: 1;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .body {
      fill: #d3ecff;
    }
    .edge {
      fill: none;
      stroke: #2f4a8a;
      stroke-width: 1.8;
      stroke-linejoin: round;
    }
    :host([data-part='edge']) .edge {
      stroke: #d98200;
      stroke-width: 3.4;
    }
    .face {
      fill: #ffbf3a;
    }
    circle {
      fill: #ffbf3a;
      stroke: #7a4300;
      stroke-width: 1.2;
    }
  `,
})
export class PartIcon {
  readonly part = input.required<PartKind>();
  protected readonly corners = [
    { x: 4, y: 11 },
    { x: 21, y: 11 },
    { x: 21, y: 28 },
    { x: 4, y: 28 },
    { x: 11, y: 4 },
    { x: 28, y: 4 },
    { x: 28, y: 21 },
  ] as const;
}

/** A clue as a picture, for children who do not read yet. */
@Component({
  selector: 'app-clue-icon',
  imports: [PartIcon],
  host: { 'aria-hidden': 'true' },
  template: `@if (part(); as part) {
      <app-part-icon [part]="part.kind" />
      <span class="n">{{ part.n }}</span>
    } @else {
      <svg viewBox="0 0 32 32">
        @switch (clue().kind) {
          @case ('alike') {
            <path class="line" d="M5 9h22M5 16h22M5 23h22" />
          }
          @case ('unlike') {
            <path class="line" d="M5 9h22M5 16h12M5 23h17" />
          }
          @case ('rolls') {
            <path class="ground" d="M2 14v15h28z" />
            <circle class="glass" cx="15" cy="12" r="7" />
            <path class="line thin" d="M23 7c4 1 6 4 6 8m0 0-3-2m3 2 2-3" />
          }
          @case ('stays') {
            <path class="ground" d="M2 25h28v4H2z" />
            <path class="glass" d="M9 11h14v14H9z" />
            <path class="line thin" d="M4 8v6M28 8v6" />
          }
          @case ('noFlat') {
            <path class="glass" d="M7 10h18v13H7z" />
            <path class="no" d="M4 28 28 4" />
          }
          @case ('tip') {
            <path class="glass" d="M16 5 27 28H5z" />
            <circle class="dot" cx="16" cy="5" r="3.6" />
          }
          @default {
            @switch (shape()) {
              @case ('circle') {
                <circle class="glass" cx="16" cy="16" r="11" />
              }
              @case ('square') {
                <path class="glass" d="M6 6h20v20H6z" />
              }
              @default {
                <path class="glass" d="M16 5 28 27H4z" />
              }
            }
          }
        }
      </svg>
      @if (times(); as n) {
        <span class="n">{{ n }}</span>
      }
    }`,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 4px;
      flex: none;
    }
    svg {
      width: 32px;
      height: 32px;
    }
    .n {
      min-width: 1ch;
      font-size: 22px;
      font-weight: 600;
      line-height: 1;
    }
    .line,
    .no {
      fill: none;
      stroke: #d98200;
      stroke-width: 3.4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .thin {
      stroke-width: 2.2;
    }
    .no {
      stroke: #b3214d;
    }
    .glass {
      fill: #d3ecff;
      stroke: #2f4a8a;
      stroke-width: 2;
      stroke-linejoin: round;
    }
    .ground {
      fill: #c9b08c;
    }
    .dot {
      fill: #ffbf3a;
      stroke: #7a4300;
      stroke-width: 1.2;
    }
  `,
})
export class ClueIcon {
  readonly clue = input.required<Clue>();
  protected readonly part = computed(() => {
    const clue = this.clue();
    return clue.kind === 'count' ? { kind: clue.part, n: clue.n } : null;
  });
  protected readonly shape = computed(() => {
    const clue = this.clue();
    return clue.kind === 'shape' ? clue.shape : null;
  });
  protected readonly times = computed(() => {
    const clue = this.clue();
    return clue.kind === 'shape' ? clue.n : null;
  });
}
