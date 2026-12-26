import { Component, computed, inject, input, output } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { partArt } from './fair-art';
import { FairArt } from './fair-art-view';
import { isRow, type Kit } from './fair-tasks';
import { FairWords } from './fair-words';

/**
 * The parts to put together, one row per kind of part. A tap takes one into the hand; for a row
 * of lanterns it goes onto the next hook, and a second tap takes it down again.
 */
@Component({
  selector: 'app-fair-parts',
  imports: [FairArt],
  template: `@for (row of rows(); track $index) {
    <div class="row" role="group" [attr.aria-label]="row.label">
      @for (part of row.parts; track part.choice) {
        <button
          type="button"
          class="part"
          [class.held]="part.held"
          [disabled]="disabled()"
          [attr.aria-label]="part.hook ? part.name + ' ' + part.hook : part.name"
          [attr.aria-pressed]="part.held"
          (click)="choose.emit({ row: row.index, choice: part.choice })"
        >
          <app-fair-art [art]="part.art" />
          @if (part.hook) {
            <span class="hook" aria-hidden="true">{{ part.hook }}</span>
          }
        </button>
      }
    </div>
  }`,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 8px 16px;
      min-width: 0;
    }
    .row {
      display: flex;
      gap: 7px;
      padding: 5px;
      border-radius: var(--radius-tile);
      background: #e4d6fa;
    }
    .part {
      position: relative;
      display: grid;
      place-items: center;
      width: 54px;
      height: 52px;
      padding: 0;
      border: 0;
      border-radius: 13px;
      background: var(--paper);
      cursor: pointer;
      box-shadow: 0 3px 0 #a98fd3;
    }
    .part.held {
      box-shadow:
        inset 0 0 0 4px #4d2d85,
        0 1px 0 #a98fd3;
      translate: 0 2px;
    }
    app-fair-art {
      width: 40px;
      height: 40px;
    }
    .hook {
      position: absolute;
      top: -7px;
      right: -5px;
      min-width: 22px;
      border-radius: 11px;
      background: #4d2d85;
      color: var(--paper);
      font-size: 14px;
      font-weight: 700;
      line-height: 22px;
      text-align: center;
    }
    .part[disabled] {
      opacity: 0.6;
      cursor: default;
    }
    .part:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 2px;
    }
    @media (max-width: 520px) {
      :host {
        gap: 6px 7px;
      }
      .row {
        gap: 5px;
        padding: 4px;
      }
      .part {
        width: 46px;
        height: 46px;
      }
      app-fair-art {
        width: 36px;
        height: 36px;
      }
    }
    @media (orientation: landscape) and (max-height: 520px) {
      :host {
        gap: 6px;
      }
      .part {
        width: 46px;
        height: 44px;
      }
      app-fair-art {
        width: 34px;
        height: 34px;
      }
      .row {
        padding: 3px;
        gap: 5px;
      }
    }
  `,
})
export class FairParts {
  private readonly i = inject(LocaleService);
  readonly kit = input.required<Kit>();
  readonly hand = input.required<readonly (number | null)[]>();
  readonly disabled = input(false);
  readonly choose = output<{ row: number; choice: number }>();

  protected readonly rows = computed(() => {
    const kit = this.kit();
    const hand = this.hand();
    const words = new FairWords(this.i.locale());
    const row = isRow(kit);
    const lanterns = kit.what === 'lanterns';
    return kit.parts.map((parts, index) => ({
      index,
      label: words.row(kit, index),
      parts: parts.map((part, choice) => {
        const hook = lanterns ? hand.indexOf(choice) + 1 : 0;
        return {
          choice,
          art: partArt(part),
          name: words.part(part),
          hook,
          held: row ? hand.includes(choice) : hand[index] === choice,
        };
      }),
    }));
  });
}
