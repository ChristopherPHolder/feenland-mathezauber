import { Component, computed, input } from '@angular/core';
import { Icon } from '@feenland/ui';
import { PastureIcon, type PastureIconKind } from './pasture-icon';
import { layoutFor } from './pasture-layout';
import { colOf, isOne, isRinged, rowOf, type Cells } from './pasture-shapes';
import {
  fenceIn,
  grants,
  leastFence,
  mostFence,
  pondOf,
  type Order,
  type Task,
} from './pasture-tasks';

/** One sign in the bubble: a picture with a number, or a picture alone. */
export interface Sign {
  readonly icon: PastureIconKind;
  readonly text?: string;
  /** The running number, in the levels where reshaping is a riddle. */
  readonly now?: number;
  /** The running number is what is wanted. */
  readonly met?: boolean;
  /** This rectangle is crossed out: its cells, wide and high. */
  readonly not?: readonly [number, number];
  /** This meadow, and the same one with every side twice as long. */
  readonly small?: Order['small'];
}

/** What the dragon wants, in pictures: it says the same as the sentence, never the answer. */
export function orderSigns(task: Task, laid: Cells, asking: boolean): readonly Sign[] {
  const ASK = '?';
  if (task.kind === 'compare')
    return [task.what === 'tiles' ? { icon: 'tile', text: 'big' } : { icon: 'fence', text: 'max' }];
  if (task.kind === 'fence') return [{ icon: 'fence', text: asking ? ASK : undefined }];
  if (task.kind === 'count') {
    const { what } = task.ask;
    if (what === 'rows')
      return [
        // What is known, then what is asked.
        task.standing.length
          ? { icon: 'fence', text: `${fenceIn(task, task.cells).length}` }
          : { icon: 'tile', text: `${task.cells.length}` },
        { icon: 'row', text: ASK },
      ];
    const signs: Sign[] = [
      { icon: what === 'tiles' || what === 'needed' ? 'tile' : 'fence', text: ASK },
    ];
    if (task.brook) signs.push({ icon: 'mirror' });
    if (task.halves) signs.push({ icon: 'half' });
    if (task.wall) signs.push({ icon: 'wall' });
    return signs;
  }
  const { order, grid } = task;
  // No number of tiles: how many it takes is what there is to find out.
  if (order.shape === 'mirror') return [{ icon: 'mirror' }];
  if (order.small) return [{ icon: 'tile', small: order.small }];
  if (order.shape === 'plot') return [{ icon: 'tile', text: asking ? ASK : undefined }];
  const n = laid.length;
  const fence = n ? fenceIn(task, laid).length : 0;
  const whole = n > 0 && isOne(grid, laid);
  const signs: Sign[] = [
    {
      icon: 'tile',
      // As many as there can be: for the child to find, so no number and no tick.
      text: order.full ? 'big' : `${order.tiles}`,
      ...(task.counts ? { now: n, met: n === order.tiles } : {}),
    },
  ];
  if (order.fence !== null) {
    const goal =
      order.fence === 'least'
        ? leastFence(order.tiles ?? n)
        : order.fence === 'most'
          ? mostFence(order.tiles ?? n)
          : order.fence;
    signs.push({
      icon: 'fence',
      // The shortest and the longest fence are for the child to find: no number, and no tick.
      text: order.fence === 'least' ? 'min' : order.fence === 'most' ? 'max' : `${order.fence}`,
      now: fence,
      met: typeof order.fence === 'number' && fence === goal && whole,
    });
  }
  if (order.shape === 'rect')
    signs.push(order.not ? { icon: 'rect', not: order.not } : { icon: 'rect' });
  if (order.ring)
    signs.push({
      icon: 'ring',
      ...(task.counts ? { met: isRinged(grid, laid, pondOf(task.things)) } : {}),
    });
  if (task.wall) signs.push({ icon: 'wall' });
  if (task.brush === 'row') signs.push({ icon: 'rows' });
  for (const wish of order.wishes)
    signs.push({ icon: wish, met: whole && grants(grid, laid, wish) });
  return signs;
}

/** The running number's letters and the room at its sides, on the page and in a film. */
const TAG = { page: { least: 15, pad: 8 }, film: { least: 11, pad: 4 } } as const;
/** The bubble's padding and edge, and the space between its rows. */
const FRAME = { x: 30, y: 24, row: 6 } as const;

/** The picture of a meadow that grows is this much wider than high. */
const TWICE_WIDE = 2.7;
/** A small meadow, an arrow, and its outline with every side twice as long, 27 by 10. */
function growing({ grid, cells }: NonNullable<Order['small']>) {
  const unit = Math.min(12 / (grid.cols * 2), 9 / (grid.rows * 2));
  const squares = (middle: number, size: number) => {
    const [left, top] = [middle - (grid.cols * size) / 2, 5 - (grid.rows * size) / 2];
    return cells
      .map(
        (cell) =>
          `M${left + colOf(grid, cell) * size} ${top + rowOf(grid, cell) * size}h${size}v${size}h${-size}z`,
      )
      .join('');
  };
  return { small: squares(4, unit), big: squares(20, unit * 2) };
}

/** How wide and high the signs stand at this size, wrapped as the bubble wraps them. */
export function signsBox(
  signs: readonly Sign[],
  size: number,
  width: number,
  tight = false,
): { width: number; height: number } {
  const { least, pad } = tight ? TAG.film : TAG.page;
  const letters = Math.max(least, size * 0.42);
  let [x, widest, height, row] = [0, 0, 0, 0];
  for (const { text, now, met, small } of signs) {
    const drawn = text && !/^[\d?]+$/.test(text) ? size : size * 0.56 * (text?.length ?? 0);
    const own = small ? size * TWICE_WIDE : size + (text ? size * 0.16 + drawn : 0);
    // Room for two digits and the tick, so nothing moves when the number is reached.
    const tag = now === undefined ? 0 : letters * 2.55 + pad * 2;
    const below = tag ? letters * 1.25 + 6 : met === undefined ? 0 : 24;
    const [wide, high] = [Math.max(own, tag), size + below];
    if (x && x + size * 0.35 + wide > width) {
      height += row + FRAME.row;
      [x, row] = [0, 0];
    }
    x += (x ? size * 0.35 : 0) + wide;
    widest = Math.max(widest, x);
    row = Math.max(row, high);
  }
  return { width: widest, height: height + row };
}
/** The biggest signs that fit in the bubble. */
export function signSize(
  signs: readonly Sign[],
  bubble: { readonly width: number; readonly height: number },
  tight = false,
): number {
  const room = { width: bubble.width - FRAME.x, height: bubble.height - FRAME.y };
  for (let size = 54; size > 15; size--) {
    const box = signsBox(signs, size, room.width, tight);
    if (box.width <= room.width && box.height <= room.height) return size;
  }
  return 15;
}

/** The bubble beside the dragon: its order in pictures. */
@Component({
  selector: 'app-pasture-order',
  imports: [Icon, PastureIcon],
  template: `<div
    class="bubble"
    [class.wide]="at().wide"
    [style.left.px]="at().bubble.x"
    [style.top.px]="at().bubble.y"
    [style.max-width.px]="at().bubble.width"
    [style.max-height.px]="at().bubble.height"
    [class.tight]="tight()"
    [style.--s.px]="sign()"
  >
    @for (sign of signs(); track $index) {
      <span class="sign" [class.met]="sign.met">
        @if (sign.not; as not) {
          <svg class="not" [attr.viewBox]="'-1 -1 ' + (not[0] + 2) + ' ' + (not[1] + 2)">
            @for (cell of cellsOf(not); track $index) {
              <rect [attr.x]="cell[0]" [attr.y]="cell[1]" width="1" height="1" />
            }
            <path [attr.d]="'M-.5-.5L' + (not[0] + 0.5) + ' ' + (not[1] + 0.5)" />
          </svg>
        } @else if (sign.small; as small) {
          <svg class="twice" viewBox="0 0 27 10">
            <path class="big" [attr.d]="growing(small).big" />
            <path class="little" [attr.d]="growing(small).small" />
            <path class="arrow" d="M8.800 5h3.200M10.700 3.500 12.200 5l-1.500 1.500" />
          </svg>
        } @else {
          <app-pasture-icon [kind]="sign.icon" />
        }
        @if (sign.text; as text) {
          <span class="number">
            @switch (text) {
              @case ('min') {
                <svg class="mark" viewBox="0 0 28 24">
                  <path d="M2 12h8M26 12h-8M6.5 7.5 11 12l-4.5 4.500M21.5 7.5 17 12l4.5 4.5" />
                </svg>
              }
              @case ('max') {
                <svg class="mark" viewBox="0 0 28 24">
                  <path d="M12 12H3M16 12h9M7.5 7.5 3 12l4.5 4.500M20.5 7.5 25 12l-4.5 4.5" />
                </svg>
              }
              @case ('big') {
                <svg class="mark" viewBox="0 0 28 24">
                  <path d="M16 10l7-7M16 3h7v7M12 14l-7 7M5 14v7h7" />
                </svg>
              }
              @default {
                {{ text }}
              }
            }
          </span>
        }
        @if (sign.now !== undefined) {
          <span class="now">
            @if (sign.met) {
              <ui-icon kind="check" />
            }
            {{ sign.now }}
          </span>
        } @else if (sign.met) {
          <ui-icon class="tick" kind="check" />
        }
      </span>
    }
  </div>`,
  styleUrl: './pasture-order.css',
  host: { 'aria-hidden': 'true' },
})
export class PastureOrder {
  readonly task = input.required<Task>();
  readonly laid = input<Cells>([]);
  readonly asking = input(false);
  /** In the small picture of a film the running numbers are small too. */
  readonly tight = input(false);
  readonly width = input(0);
  readonly height = input(0);
  /** The time track lies across the top. */
  readonly timed = input(false);

  protected readonly at = computed(() =>
    layoutFor(this.width(), this.height(), this.task().grid, this.timed()),
  );
  protected readonly signs = computed(() => orderSigns(this.task(), this.laid(), this.asking()));
  /** As big as the bubble allows, by how much stands in it. */
  protected readonly sign = computed(() => signSize(this.signs(), this.at().bubble, this.tight()));
  protected readonly growing = growing;
  protected cellsOf([wide, high]: readonly [number, number]) {
    return Array.from({ length: wide * high }, (_, n) => [n % wide, Math.floor(n / wide)] as const);
  }
}
