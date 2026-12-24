import { Component, computed, input } from '@angular/core';
import { Icon } from '@feenland/ui';
import { PastureIcon, type PastureIconKind } from './pasture-icon';
import { layoutFor } from './pasture-layout';
import { fenceLength, isOne, isRinged, type Cells } from './pasture-shapes';
import { grants, leastFence, mostFence, pondOf, type Task } from './pasture-tasks';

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
}

/** What the dragon wants, in pictures: it says the same as the sentence, never the answer. */
export function orderSigns(task: Task, laid: Cells, asking: boolean): readonly Sign[] {
  const ASK = '?';
  if (task.kind === 'compare')
    return [task.what === 'tiles' ? { icon: 'tile', text: 'big' } : { icon: 'fence', text: 'max' }];
  if (task.kind === 'fence') return [{ icon: 'fence', text: asking ? ASK : undefined }];
  if (task.kind === 'count')
    return [
      {
        icon: task.ask.what === 'tiles' || task.ask.what === 'needed' ? 'tile' : 'fence',
        text: ASK,
      },
    ];
  const { order, grid } = task;
  if (order.shape === 'plot') return [{ icon: 'tile', text: asking ? ASK : undefined }];
  const n = laid.length;
  const fence = n ? fenceLength(grid, laid) : 0;
  const whole = n > 0 && isOne(grid, laid);
  const signs: Sign[] = [
    {
      icon: 'tile',
      text: `${order.tiles}`,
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
  if (task.brush === 'row') signs.push({ icon: 'rows' });
  for (const wish of order.wishes)
    signs.push({ icon: wish, met: whole && grants(grid, laid, wish) });
  return signs;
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
  readonly width = input(0);
  readonly height = input(0);

  protected readonly at = computed(() => layoutFor(this.width(), this.height(), this.task().grid));
  protected readonly signs = computed(() => orderSigns(this.task(), this.laid(), this.asking()));
  /** As big as the bubble allows, by how much stands in it. */
  protected readonly sign = computed(() => {
    const { bubble } = this.at();
    const signs = this.signs();
    const running = signs.some(({ now }) => now !== undefined);
    const units = signs.reduce((sum, one) => sum + (one.text ? 2.35 : 1.35), 0.7);
    const rows = units > 5.6 ? 2 : 1;
    const high = (bubble.height - 26) / (rows * (running ? 1.75 : 1.2));
    return Math.max(
      17,
      Math.min(54, high, (bubble.width - 26) / (units / rows + (rows > 1 ? 0.5 : 0))),
    );
  });
  protected cellsOf([wide, high]: readonly [number, number]) {
    return Array.from({ length: wide * high }, (_, n) => [n % wide, Math.floor(n / wide)] as const);
  }
}
