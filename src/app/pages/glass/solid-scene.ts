import { Component, computed, inject } from '@angular/core';
import { SolidMotion } from './solid-motion';
import type { SolidId } from './solid-shapes';
import { partSpots, pathOf, strokesOf } from './solid-view';

/**
 * The solids on Iris's bench drawn flat, for devices without 3D and for the tests: clear glass
 * with its hidden edges dashed, seen through the same projection as the 3D world.
 */
@Component({
  selector: 'app-solid-scene',
  host: { 'aria-hidden': 'true' },
  template: `@if (motion.live(); as picture) {
    <svg [attr.viewBox]="'0 0 ' + picture.width + ' ' + picture.height">
      @if (picture.board; as board) {
        <rect
          class="shelf"
          [attr.x]="board.left"
          [attr.y]="board.y"
          [attr.width]="board.right - board.left"
          height="10"
          rx="4"
        />
      }
      @for (thing of things(); track thing.key) {
        <g [style.opacity]="thing.shown">
          @for (stroke of thing.strokes; track $index) {
            <path
              [class]="stroke.kind"
              [class.lit]="stroke.lit"
              [class.glow]="thing.glow"
              [attr.d]="stroke.d"
            />
          }
          @for (dot of thing.dots; track $index) {
            <circle class="corner" [attr.cx]="dot.x" [attr.cy]="dot.y" r="9" />
          }
        </g>
      }
    </svg>
  }`,
  styles: `
    :host {
      display: block;
      height: 100%;
      background:
        radial-gradient(ellipse at 50% 46%, #6d62b8, transparent 62%),
        linear-gradient(#2c2658, #433a7c 70%, #5a4a86);
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .shelf {
      fill: #a8794c;
    }
    path {
      fill: none;
      stroke: #f2faff;
      stroke-width: 3;
      stroke-linejoin: round;
      stroke-linecap: round;
    }
    .back {
      fill: #9fd3ff33;
      stroke: none;
    }
    .front {
      fill: #c4e6ff4d;
      stroke: none;
    }
    .curved {
      fill: #a9d6fb8c;
    }
    .flat {
      fill: #ffb3cae6;
      stroke: #ffe3ec;
    }
    .hidden {
      stroke: #bcd6f7;
      stroke-width: 2;
      stroke-dasharray: 5 7;
    }
    .glow:is(.front, .curved, .flat) {
      fill: #ffdf8acc;
    }
    .lit:is(.front, .back) {
      fill: #ffc23dd9;
    }
    .lit:is(.line, .hidden) {
      stroke: #ffc23d;
      stroke-width: 8;
      stroke-dasharray: none;
    }
    .lit.hidden {
      stroke-width: 5;
      opacity: 0.7;
    }
    .corner {
      fill: #ffc23d;
      stroke: #fff4d6;
      stroke-width: 2;
    }
  `,
})
export class SolidScene {
  protected readonly motion = inject(SolidMotion);
  protected readonly things = computed(() => {
    const picture = this.motion.live();
    if (!picture) return [];
    return picture.things.map((thing) => {
      const strokes = strokesOf(picture.lens, thing.at, thing.id);
      const isLit = (kind: string, index: number) =>
        thing.lit?.kind === kind && thing.lit.parts.includes(index);
      return {
        key: thing.key,
        shown: thing.shown,
        glow: thing.glow > 0.4,
        strokes: strokes.map((stroke) => ({
          kind: stroke.kind,
          d: pathOf(stroke.points, stroke.closed),
          lit: !!stroke.part && isLit(stroke.part.kind, stroke.part.index),
        })),
        dots:
          thing.lit?.kind === 'corner'
            ? partSpots(picture.lens, thing.at, thing.id as SolidId, 'corner')
                .filter((spot) => isLit('corner', spot.index))
                .map((spot) => spot.at)
            : [],
      };
    });
  });
}
