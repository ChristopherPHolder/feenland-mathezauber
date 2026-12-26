import { Component, computed, input } from '@angular/core';
import { ANY_BALL, ballArt, comboArt, partArt, pouchArt, wordArt, type Art } from './fair-art';
import { FairArt } from './fair-art-view';
import { stallKind } from './fair-frames';
import { placeWish, project, stallFor } from './fair-layout';
import { isRow, type Kit, type Order, type Task } from './fair-tasks';
import type { Kind } from './fair-things';
import { faceSign } from './fair-twists';

/** One sign in the bubble: a picture, or a number or mark. */
export interface Sign {
  readonly art?: Art;
  readonly text?: string;
  /** The wish is for any ball but this one. */
  readonly not?: boolean;
  readonly small?: boolean;
  readonly tile?: boolean;
  /** A tile with more than one number on it. */
  readonly wide?: boolean;
}

const ball = (kind: Kind, more: Partial<Sign> = {}): Sign => ({ art: ballArt(kind), ...more });
const mark = (text: string): Sign => ({ text });
const ASK = mark('?');

const choices = ({ parts }: Kit) => parts[0].map((part) => ({ art: partArt(part), small: true }));

function orderSigns(order: Order): readonly Sign[] {
  switch (order.is) {
    case 'certain':
    case 'impossible':
      return [ball(order.a), mark('='), { art: wordArt(order.is) }];
    case 'more':
    case 'likely':
      return [ball(order.a), mark('>'), ball(order.b, { small: true })];
    case 'same':
      return order.kinds.flatMap((kind, n) => (n ? [mark('='), ball(kind)] : [ball(kind)]));
    case 'most':
      return [ball(order.a), mark('>'), ...order.others.map((kind) => ball(kind, { small: true }))];
    // The same ball in a small bag and in a big one: the same chance.
    case 'like':
      return [{ art: pouchArt(order.a) }, mark('='), { art: pouchArt(order.a) }];
  }
}

/** What the guest wants, in pictures: it says the same as the question and never the answer. */
export function wishSigns(task: Task): readonly Sign[] {
  switch (task.kind) {
    case 'word':
      return [...task.wish.kinds.map((kind) => ball(kind, { not: task.wish.not })), ASK];
    case 'which':
      return [...task.drawn.map((kind) => ball(kind, { small: true })), ASK];
    case 'pair':
      return [...task.pair.map((kind) => (kind ? ball(kind) : { art: ANY_BALL })), ASK];
    case 'sure':
      return [
        { ...ASK, tile: true },
        mark('→'),
        ...(task.want
          ? Array.from({ length: task.need }, () => ball(task.want!))
          : [{ art: ANY_BALL }, mark('='), { art: ANY_BALL }]),
      ];
    case 'faces':
      return [
        { text: faceSign(task.left), tile: true, wide: true },
        ASK,
        { text: faceSign(task.right), tile: true, wide: true },
      ];
    case 'more':
    case 'spin':
      return [ball(task.left), ASK, ball(task.right)];
    case 'bags':
      return [ball(task.want), ASK];
    case 'dice':
      return [{ text: `${task.left}`, tile: true }, ASK, { text: `${task.right}`, tile: true }];
    case 'fill':
    case 'wheel':
      return orderSigns(task.order);
    case 'count':
      if (isRow(task)) return [...choices(task), mark('×'), ASK];
      return [
        {
          art: comboArt(
            task,
            task.parts.map(() => 0),
          ),
        },
        mark('×'),
        ASK,
      ];
    case 'ways':
      // What belongs together: every lantern in some order, or one of each kind of part.
      if (isRow(task)) return [...choices(task), ASK];
      // What nobody may have, crossed out: the rest is for the child to find.
      if (task.bans?.length)
        return [ASK, ...task.bans.map((ban) => ({ art: comboArt(task, ban), not: true }))];
      // Shown with one that is on the shelf already, so the bubble never names a missing one.
      return [
        ...task.parts.flatMap((parts, n) => [
          ...(n ? [mark('+')] : []),
          { art: partArt(parts[task.given[0]?.[n] ?? 0]) },
        ]),
      ];
  }
}

/** The bubble beside the guest whose turn it is, over the 3D scene and the flat one alike. */
@Component({
  selector: 'app-fair-wish',
  imports: [FairArt],
  template: `<div
    class="bubble"
    [style.left.px]="box().x"
    [style.top.px]="box().y"
    [style.width.px]="box().width"
    [style.height.px]="box().height"
    [style.--s.px]="box().sign"
  >
    @for (sign of signs(); track $index) {
      @if (sign.art; as art) {
        <span class="picture" [class.small]="sign.small" [class.not]="sign.not">
          <app-fair-art [art]="art" />
        </span>
      } @else {
        <span [class]="sign.wide ? 'tile wide' : sign.tile ? 'tile' : 'mark'">{{ sign.text }}</span>
      }
    }
    @if (size(); as size) {
      <span class="size">{{ size }}</span>
    }
  </div>`,
  styleUrl: './fair-wish.css',
  host: { 'aria-hidden': 'true' },
})
export class FairWish {
  readonly task = input.required<Task>();
  readonly width = input(0);
  readonly height = input(0);
  readonly timed = input(false);

  protected readonly signs = computed(() => wishSigns(this.task()));
  /** The order says how many balls the bag gets. */
  protected readonly size = computed(() => {
    const task = this.task();
    return task.kind === 'fill' ? task.size : null;
  });
  protected readonly box = computed(() => {
    const stall = stallFor(this.width(), this.height(), this.timed());
    const place = placeWish(stall, stallKind(this.task()));
    const height = place.height * stall.scale;
    const most = place.width * stall.scale;
    const signs = this.signs();
    // Marks are half as wide as pictures; the bubble is only as wide as it has to be.
    const units = signs.reduce(
      (sum, sign) =>
        sum + (sign.wide ? 1.5 : sign.art || sign.tile ? (sign.small ? 0.76 : 1) : 0.62),
      0,
    );
    const sign = Math.min(height * 0.74, (most * 0.9) / (units + 0.2));
    const width = Math.min(most, sign * (units + 0.35) + 10);
    const from = project(stall, place.x - place.width / 2, place.y);
    return { x: from.x, y: from.y, width, height: Math.min(height, sign * 1.4), sign };
  });
}
