import { Component, computed, inject, input, output } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { DragToZone } from '../../shared/drag-to-zone';
import { WeaverBead } from './weaver-bead';
import type { BeadId } from './weaver-beads';
import type { Answer } from './weaver-levels';
import { weaverText, type WeaverMessageKey } from './weaver-messages';

/**
 * The basket under the loom: the beads or number beads to choose from. A tap threads one;
 * dragging it onto the loom does the same.
 */
@Component({
  selector: 'app-weaver-basket',
  imports: [WeaverBead, DragToZone],
  template: `<div
    class="basket"
    role="group"
    [attr.aria-label]="t(numbers() ? 'numbers' : 'basket')"
  >
    @for (item of items(); track $index) {
      <button
        type="button"
        class="pick"
        [disabled]="disabled()"
        [appDragToZone]="zone()"
        (dropped)="choose.emit(item.answer)"
        (click)="choose.emit(item.answer)"
        [attr.aria-label]="item.label"
      >
        <app-weaver-bead [bead]="item.bead" [number]="item.number" />
      </button>
    }
  </div>`,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .basket {
      display: flex;
      justify-content: center;
      gap: 10px;
      padding: 10px 12px 14px;
      border-radius: 18px 18px 34px 34px;
      background:
        repeating-linear-gradient(90deg, #ffffff1f 0 9px, #7c4a2214 9px 18px),
        repeating-linear-gradient(#ffffff26 0 7px, #7c4a221c 7px 14px), #d79f5f;
      box-shadow:
        inset 0 0 0 3px #a8713a,
        inset 0 9px 0 #b9793f;
    }
    .pick {
      display: grid;
      place-items: center;
      flex: 0 1 84px;
      min-width: 56px;
      min-height: 60px;
      padding: 6px;
      border: 0;
      border-radius: var(--radius-tile);
      background: var(--paper);
      box-shadow:
        inset 0 0 0 2px #e3c08d,
        0 4px 0 #a8713a;
      cursor: pointer;
      touch-action: none;
    }
    .pick app-weaver-bead {
      width: min(100%, 58px);
      pointer-events: none;
    }
    .pick:active:not([disabled]) {
      translate: 0 3px;
    }
    .pick[disabled] {
      cursor: default;
      opacity: 0.6;
    }
    .pick:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 3px;
    }
    @media (orientation: landscape) and (max-height: 520px) {
      .basket {
        gap: 7px;
        padding: 9px 8px 10px;
        border-radius: 14px 14px 24px 24px;
      }
      .pick {
        min-width: 46px;
        min-height: 50px;
        padding: 4px;
      }
      .pick app-weaver-bead {
        width: min(100%, 42px);
      }
    }
  `,
})
export class WeaverBasket {
  private readonly i = inject(LocaleService);
  readonly answers = input.required<readonly Answer[]>();
  readonly disabled = input(false);
  /** The loom, where a dragged bead is dropped. */
  readonly zone = input<HTMLElement>();
  readonly choose = output<Answer>();

  protected readonly numbers = computed(() => typeof this.answers()[0] === 'number');
  protected readonly items = computed(() =>
    this.answers().map((answer) => {
      const number = typeof answer === 'number' ? answer : null;
      const bead: BeadId | null = typeof answer === 'number' ? null : answer;
      const label = bead
        ? this.t('threadBead', { bead: this.t(bead) })
        : this.t('threadNumber', { n: number ?? 0 });
      return { answer, bead, number, label };
    }),
  );

  protected t(key: WeaverMessageKey, values: Record<string, string | number> = {}) {
    return weaverText(this.i.locale(), key, values);
  }
}
