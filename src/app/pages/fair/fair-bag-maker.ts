import { Component, computed, inject, input, output } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { FairArt } from './fair-art-view';
import { ballArt } from './fair-art';
import { fairText } from './fair-messages';
import { bagSize, type Bag, type Kind } from './fair-things';
import { FairWords } from './fair-words';

/** The balls beside the bag: a tap on one puts it in, the minus under it takes one out. */
@Component({
  selector: 'app-fair-bag-maker',
  imports: [FairArt],
  template: `<div class="balls" role="group" [attr.aria-label]="label()">
    @for (item of items(); track item.kind) {
      <div class="one">
        <button
          type="button"
          class="add"
          [disabled]="disabled() || full()"
          [attr.aria-label]="item.more"
          (click)="put(item.kind, 1)"
        >
          <app-fair-art [art]="item.art" />
          <span class="plus" aria-hidden="true">+</span>
        </button>
        <button
          type="button"
          class="less"
          [disabled]="disabled() || !item.count"
          (click)="put(item.kind, -1)"
        >
          <span class="sr-only">{{ item.less }} ({{ item.count }})</span
          ><span aria-hidden="true">−</span
          ><span class="count" aria-hidden="true">{{ item.count }}</span>
        </button>
      </div>
    }
  </div>`,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .balls {
      display: flex;
      justify-content: center;
      gap: clamp(6px, 2vw, 14px);
    }
    .one {
      display: grid;
      gap: 6px;
      flex: 0 1 92px;
      min-width: 0;
    }
    button {
      min-width: 0;
      padding: 0;
      border: 0;
      border-radius: var(--radius-tile);
      background: var(--paper);
      color: var(--ink);
      font: inherit;
      cursor: pointer;
      box-shadow:
        inset 0 0 0 2px #c3aee6,
        0 3px 0 #a98fd3;
    }
    .add {
      position: relative;
      display: grid;
      place-items: center;
      min-height: 60px;
    }
    .add app-fair-art {
      width: 46px;
      height: 46px;
    }
    .plus {
      position: absolute;
      right: 4px;
      bottom: 3px;
      display: grid;
      place-items: center;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: #4d2d85;
      color: var(--paper);
      font-size: 19px;
      font-weight: 700;
      line-height: 1;
    }
    .less {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      min-height: 44px;
      font-size: 22px;
      font-weight: 700;
    }
    .count {
      min-width: 1.3em;
      border-radius: var(--radius-chip);
      background: #efe6ff;
      font-size: 18px;
      font-variant-numeric: tabular-nums;
      text-align: center;
    }
    button[disabled] {
      opacity: 0.55;
      cursor: default;
    }
    button:active:not([disabled]) {
      translate: 0 2px;
    }
    button:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 2px;
    }
    @media (orientation: landscape) and (max-height: 520px) {
      .add {
        min-height: 50px;
      }
      .add app-fair-art {
        width: 38px;
        height: 38px;
      }
      .less {
        gap: 6px;
      }
      .balls {
        gap: 6px;
      }
    }
  `,
})
export class FairBagMaker {
  private readonly i = inject(LocaleService);
  readonly kinds = input.required<readonly Kind[]>();
  readonly bag = input.required<Bag>();
  /** The bag is full with this many. */
  readonly limit = input.required<number>();
  readonly disabled = input(false);
  readonly bagChange = output<Bag>();

  protected readonly full = computed(() => bagSize(this.bag()) >= this.limit());
  protected readonly label = computed(() => fairText(this.i.locale(), 'bagButtons'));
  protected readonly items = computed(() => {
    const words = new FairWords(this.i.locale());
    return this.kinds().map((kind) => ({
      kind,
      count: this.bag()[kind],
      art: ballArt(kind),
      more: words.ballMore(kind),
      less: words.ballLess(kind),
    }));
  });

  protected put(kind: Kind, by: 1 | -1) {
    const bag = this.bag();
    this.bagChange.emit({ ...bag, [kind]: Math.max(0, bag[kind] + by) });
  }
}
