import { Component, computed, input } from '@angular/core';
import { FarmGood } from './farm-art';
import type { FarmFrame } from './farm-frame';
import { footInset, type Layout, project } from './farm-layout';
import { type Beast, GIVES, GOODS, grownUp, type Pile } from './farm-rules';

/** What the trucks take, and how much of everything there is: the numbers over the scene. */
@Component({
  selector: 'app-farm-labels',
  imports: [FarmGood],
  template: `
    @for (one of orders(); track $index) {
      @if (one.what.length) {
        <span
          class="order"
          [class.beside]="alone()"
          [class.high]="one.stacked"
          [style.left.px]="one.x"
          [style.top.px]="one.y"
        >
          @for (part of one.what; track part.good) {
            <span class="part">{{ part.count }}<app-farm-good [kind]="part.good" /></span>
          }
        </span>
      }
    }
    @if (theirs(); as fox) {
      <span class="fox" [style.left.px]="fox.x" [style.top.px]="fox.y">
        @for (part of fox.what; track part.good) {
          <span class="part">{{ part.count }}<app-farm-good [kind]="part.good" /></span>
        }
      </span>
    }
    @if (frame().mood !== 'party') {
      <span class="store" [style.height.px]="foot()" [style.top.px]="floor()">
        @for (one of store(); track one.good) {
          <span class="have" [class.enough]="one.need && one.count >= one.need">
            <app-farm-good [kind]="one.good" />
            <strong>{{ one.count }}</strong>
            @if (one.need) {
              <span class="need">/ {{ one.need }}</span>
            }
          </span>
        }
      </span>
    }
  `,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      pointer-events: none;
      color: #2a2140;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      line-height: 1;
    }
    .part {
      display: flex;
      align-items: center;
      gap: 1px;
    }
    .order,
    .fox {
      position: absolute;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 2px 8px;
      box-sizing: border-box;
      width: max-content;
      translate: -50% -50%;
      padding: 4px 9px;
      border-radius: 12px;
      background: #fffdf2;
      box-shadow: 0 0 0 2px #a9713f;
      font-size: clamp(15px, 2.6cqw, 22px);
    }
    .order app-farm-good {
      width: clamp(18px, 3.4cqw, 28px);
    }
    .order.beside {
      translate: 0 -50%;
      padding: 6px 12px;
      font-size: clamp(18px, 4cqw, 30px);
    }
    .order.beside app-farm-good {
      width: clamp(22px, 5cqw, 38px);
    }
    /* A tip that points at the truck. */
    .order.beside::before {
      content: '';
      position: absolute;
      left: -9px;
      top: calc(50% - 7px);
      border: 7px solid transparent;
      border-right-color: #a9713f;
      border-left: 0;
    }
    .order.high {
      flex-direction: column;
      padding: 3px 6px;
    }
    .fox {
      translate: -100% 0;
      gap: 6px;
      padding: 2px 7px;
      box-shadow: 0 0 0 2px #1f8fd0;
      font-size: clamp(13px, 2cqw, 17px);
    }
    .fox app-farm-good {
      width: clamp(14px, 2.4cqw, 20px);
    }
    .store {
      position: absolute;
      inset: 0 0 auto;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }
    .have {
      display: flex;
      align-items: center;
      gap: 3px;
      box-sizing: border-box;
      height: calc(100% - 4px);
      padding: 0 12px 0 7px;
      border-radius: 19px;
      background: #fffdf2;
      box-shadow: 0 0 0 2px #a9713f;
      font-size: clamp(17px, 3.4cqw, 23px);
    }
    .have.enough {
      background: #ffe680;
      box-shadow: 0 0 0 2px #b8770c;
    }
    .have app-farm-good {
      width: clamp(24px, 4.5cqw, 32px);
    }
    .need {
      font-size: 0.86em;
    }
    @container (max-width: 330px) {
      .have {
        padding: 0 8px 0 4px;
      }
    }
  `,
  host: { 'aria-hidden': 'true' },
})
export class FarmLabels {
  readonly frame = input.required<FarmFrame>();
  readonly at = input.required<Layout>();

  protected readonly alone = computed(() => this.frame().trucks.length < 2);
  protected readonly foot = computed(() => footInset(this.at().height));
  /** Right below the trays. */
  protected readonly floor = computed(() => {
    const at = this.at();
    return Math.min(at.height - this.foot() - 2, project(at, 0, 0, at.front).y + 2);
  });
  protected readonly orders = computed(() => {
    const at = this.at();
    const alone = this.alone();
    return this.frame().trucks.map((order, n) => {
      const { x, z } = at.trucks[n]!;
      const spot = alone ? besideTruck(at) : project(at, x + 0.1, 0.42, z);
      return { x: spot.x, y: spot.y, what: order ? partsOf(order) : [], stacked: !alone && at.scale < 48 }; // prettier-ignore
    });
  });
  protected readonly theirs = computed(() => {
    const { farms } = this.frame();
    const at = this.at();
    const yard = at.yards[1];
    if (!yard || !farms[1]) return null;
    const { x, y } = project(at, yard.x + yard.w / 2, 0.3, yard.z - yard.d / 2);
    const what = partsOf(farms[1].goods);
    return what.length ? { x, y, what } : null;
  });
  protected readonly store = computed(() => {
    const { farms, trucks, trays } = this.frame();
    const order = this.alone() ? trucks[0] : null;
    return GOODS.flatMap((good, k) => trays[k] ? [{ good, count: farms[0]!.goods[k]!, need: order?.[k] ?? 0 }] : []); // prettier-ignore
  });
}
/** Right of the only truck. */
export const besideTruck = (at: Layout) =>
  project(at, at.trucks[0]!.x + 1.18, 0.5, at.trucks[0]!.z);
export const partsOf = (pile: Pile) =>
  GOODS.flatMap((good, k) => (pile[k] ? [{ good, count: pile[k]! }] : []));
/** What a night brings from one animal once it is big. */
export const givenBy = (beast: Beast) => partsOf(GIVES[grownUp(beast)])[0]!;
