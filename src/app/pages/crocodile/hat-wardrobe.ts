import { Component, inject, input, output } from '@angular/core';
import { CollectionRow } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { CrocodileArt } from './crocodile-art';
import { crocodileText, CrocodileMessageKey } from './crocodile-messages';
import { comparisonStage } from './comparison';
import { Hat, HatId, hats } from './crocodile-score';
/**
 * Kiki’s hat collection: one hat per level, earned with two stars, listed in level order. A hat
 * she owns is a button that puts it on her.
 */
@Component({
  selector: 'app-hat-wardrobe',
  imports: [CollectionRow, CrocodileArt],
  template: `<ui-collection-row
    class="wardrobe"
    [heading]="t('hats')"
    [count]="t('hatsCount', { n: owned().length, total: hats.length })"
    [note]="t('hatsHelp')"
  >
    <ul class="hat-list">
      @for (entry of hats; track entry.id) {
        <li
          class="hat-slot"
          [class.owned]="owns(entry)"
          [class.worn]="worn() === entry.id"
          [class.new]="fresh()?.id === entry.id"
        >
          @if (owns(entry)) {
            <button
              class="hat-pick"
              type="button"
              [attr.aria-pressed]="worn() === entry.id"
              [attr.aria-label]="label(entry)"
              (click)="wear.emit(entry.id)"
            >
              <span class="hat-art"><app-crocodile kind="hat" [hat]="entry.id" /></span>
              <span class="hat-name" aria-hidden="true">{{ t(entry.name) }}</span>
            </button>
          } @else {
            <span class="hat-art">
              <app-crocodile kind="hat" [hat]="entry.id" />
              <span class="hat-level" aria-hidden="true">{{
                t('hatLevel', { n: position(entry.stage) })
              }}</span>
              <span class="hat-level is-short" aria-hidden="true">{{ position(entry.stage) }}</span>
            </span>
            <span class="hat-name" aria-hidden="true">{{ t(entry.name) }}</span>
            <span class="sr-only">{{ label(entry) }}</span>
          }
        </li>
      }
    </ul>
  </ui-collection-row>`,
  styles: `
    :host {
      display: block;
      container-type: inline-size;
    }
    /* Seventeen hats in rows that end evenly (5, 6 or 9 a row), sized to the wardrobe itself,
       which is narrower in the outcome column than on the start page. */
    .hat-list {
      display: grid;
      grid-template-columns: repeat(var(--columns, 5), minmax(0, 1fr));
      gap: 8px;
      width: 100%;
      list-style: none;
      margin: 0;
      padding: 0;
      text-align: center;
    }
    .hat-slot {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding: 8px 4px;
      border-radius: 14px;
      background: #fff;
    }
    .hat-slot.owned {
      padding: 0;
      box-shadow: inset 0 0 0 2px #f2d27a;
    }
    .hat-pick {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      inline-size: 100%;
      block-size: 100%;
      min-block-size: 44px;
      padding: 8px 4px;
      border: 0;
      border-radius: inherit;
      background: none;
      color: inherit;
      font: inherit;
      cursor: pointer;
      touch-action: manipulation;
    }
    .hat-pick:focus-visible {
      outline: 3px solid var(--ink);
      outline-offset: 2px;
    }
    .hat-art {
      position: relative;
      display: block;
      inline-size: min(56px, 100%);
    }
    /* A hat still to win is a soft silhouette with the level that wins it, not a padlock. */
    .hat-slot:not(.owned) {
      background: #f4f1e8;
    }
    .hat-slot:not(.owned) app-crocodile {
      filter: brightness(0);
      opacity: 0.16;
    }
    .hat-level {
      position: absolute;
      left: 50%;
      bottom: -4px;
      translate: -50% 0;
      padding: 1px 6px;
      border-radius: 999px;
      background: #fff;
      color: var(--muted);
      font-size: 11px;
      font-weight: 600;
      white-space: nowrap;
    }
    .hat-level.is-short {
      display: none;
    }
    /* The hat Kiki has on stands out with a gold ring, and pops a little when picked. */
    .hat-slot.worn {
      background: #fff6d6;
      box-shadow: inset 0 0 0 3px #a86f00;
    }
    .hat-slot.worn app-crocodile {
      scale: 1.12;
    }
    .hat-slot.new {
      background: #ffe3ee;
      box-shadow: 0 0 0 3px #e0457b;
    }
    .hat-name {
      max-inline-size: 100%;
      hyphens: auto;
      overflow-wrap: anywhere;
      text-align: center;
      font-size: 12px;
      line-height: 1.2;
      color: var(--muted);
    }
    .owned .hat-name {
      color: var(--ink);
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
      border: 0;
    }
    @media (prefers-reduced-motion: no-preference) {
      .hat-slot app-crocodile {
        transition: scale 0.2s ease-out;
      }
    }
    @container (min-width: 400px) {
      .hat-list {
        --columns: 7;
      }
    }
    @container (min-width: 620px) {
      .hat-list {
        --columns: 10;
      }
    }
    @media (max-width: 640px) {
      .hat-list {
        gap: 6px;
      }
      .hat-slot,
      .hat-pick {
        padding: 6px 2px;
      }
      .hat-slot.owned {
        padding: 0;
      }
      .hat-art {
        inline-size: min(44px, 100%);
      }
      .hat-name {
        font-size: 11px;
      }
    }
    /* A phone on its side: small hats in two rows, names left out (each has a label), and only
       the level's number, because "Level 12" is wider than the hat. */
    @media (orientation: landscape) and (max-height: 500px) {
      .hat-list {
        --columns: 10;
        gap: 4px;
      }
      .hat-slot,
      .hat-pick {
        padding: 6px 2px;
      }
      .hat-slot.owned {
        padding: 0;
      }
      .hat-art {
        inline-size: 30px;
      }
      .hat-name,
      .hat-level {
        display: none;
      }
      .hat-level.is-short {
        display: block;
      }
    }
  `,
})
export class HatWardrobe {
  readonly owned = input.required<readonly Hat[]>();
  readonly fresh = input<Hat | null>(null);
  /** The hat Kiki has on. */
  readonly worn = input<HatId | 'none'>('none');
  readonly wear = output<HatId>();
  protected readonly hats = hats;
  private readonly i = inject(LocaleService);
  protected t(key: CrocodileMessageKey, values: Record<string, string | number> = {}) {
    return crocodileText(this.i.locale(), key, values);
  }
  protected owns(hat: Hat) {
    return this.owned().includes(hat);
  }
  /** Hats belong to level ids; the child sees the level's place in the list. */
  protected position(stage: number) {
    return comparisonStage(`crocodile-${stage}`)?.position ?? stage;
  }
  protected label(hat: Hat) {
    return this.t(this.owns(hat) ? 'hatOwned' : 'hatLocked', {
      hat: this.t(hat.name),
      n: this.position(hat.stage),
    });
  }
}
