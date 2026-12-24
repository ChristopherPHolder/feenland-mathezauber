import { Component, computed, inject, input, output } from '@angular/core';
import { Dragon, GRAND, stageOf } from '../../core/dragons/dragons';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import {
  EGGS_PER_CHEST,
  FORMS_PER_CHEST,
  Treasure,
  treasureById,
  TREASURES,
} from '../../core/dragons/treasures';
import { LocaleService } from '../../core/locale';
import { DragonPortraits } from '../../shared/dragon-portraits';
import { ChestIcon } from './chest-icon';
import { TreasureMessageKey, treasureText } from './treasure-messages';

/**
 * The treasures found so far, and what brings the next one. It is the dressing-up box too: a tap
 * puts a treasure on the dragon in the nest, another tap takes it off.
 */
@Component({
  selector: 'app-treasure-shelf',
  imports: [ChestIcon],
  template: `<section aria-labelledby="shelf-title">
    <div class="head">
      <h2 id="shelf-title">{{ t('shelf') }}</h2>
      <p class="count">{{ t('count', { n: i.format(found().length), total: i.format(total) }) }}</p>
    </div>
    @if (found().length) {
      <p class="help">{{ t('dress', { name: store.name(dragon()) }) }}</p>
      <ul>
        @for (treasure of found(); track treasure.id) {
          <li>
            <button
              type="button"
              [attr.aria-pressed]="wears(treasure)"
              (click)="wear.emit(treasure)"
            >
              @if (portraits.treasures()[treasure.id]; as picture) {
                <img [src]="picture" width="160" height="160" alt="" />
              } @else {
                <span class="emoji" aria-hidden="true">{{ treasure.emoji }}</span>
              }
              <span>{{ t(treasure.id) }}</span>
            </button>
          </li>
        }
      </ul>
    }
    <p class="next"><app-chest-icon />{{ next() }}</p>
  </section>`,
  styles: `
    :host {
      display: block;
      margin-top: 32px;
    }
    .head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 4px 16px;
    }
    h2 {
      margin: 0;
      font-size: 26px;
    }
    p {
      margin: 6px 0 0;
      color: var(--muted);
    }
    .count {
      margin: 0;
      font-weight: 600;
    }
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(116px, 1fr));
      gap: 12px;
      margin: 14px 0 0;
      padding: 0;
      list-style: none;
    }
    button {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      inline-size: 100%;
      block-size: 100%;
      min-block-size: 120px;
      padding: 10px 6px 12px;
      border: 3px solid transparent;
      border-radius: 22px;
      background: linear-gradient(var(--warm-ground), var(--paper) 75%);
      color: var(--ink);
      font-size: 15px;
      font-weight: 600;
      line-height: 1.2;
      box-shadow: var(--shadow-rest);
      transition: transform 0.15s;
    }
    button:hover {
      transform: translateY(-3px);
    }
    button[aria-pressed='true'] {
      border-color: var(--pink);
      background: linear-gradient(var(--pink-ground), var(--paper) 75%);
    }
    img {
      inline-size: 84px;
      block-size: 84px;
    }
    .emoji {
      font-size: 50px;
      line-height: 84px;
    }
    .next {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 14px;
      font-weight: 600;
      color: var(--ink);
    }
    app-chest-icon {
      flex: none;
      font-size: 26px;
    }
    @media (max-width: 700px) {
      ul {
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 10px;
      }
      button {
        font-size: 14px;
        min-block-size: 108px;
      }
      img {
        inline-size: 68px;
        block-size: 68px;
      }
      .emoji {
        font-size: 42px;
        line-height: 68px;
      }
    }
  `,
})
export class TreasureShelf {
  /** Who gets dressed: the dragon in the nest, or the favourite while the nest holds an egg. */
  readonly dragon = input.required<Dragon>();
  /** A treasure was tapped. */
  readonly wear = output<Treasure>();
  protected readonly store = inject(HatcheryStore);
  protected readonly portraits = inject(DragonPortraits);
  protected readonly i = inject(LocaleService);
  protected readonly total = TREASURES.length;
  protected readonly found = computed(() =>
    this.store.hatchery().treasures.map((id) => treasureById(id)!),
  );
  /** What brings the next chest: more dragons, more final forms, or points. */
  protected readonly next = computed(() => {
    const state = this.store.hatchery();
    if (this.found().length === this.total) return this.t('allFound');
    if (!this.store.growing()) {
      const left = EGGS_PER_CHEST - (state.hatched.length % EGGS_PER_CHEST);
      return left === 1 ? this.t('nextDragon') : this.t('nextDragons', { n: this.i.format(left) });
    }
    if (!state.raising) return this.t('nextPoints');
    const grand = state.hatched.filter((id) => stageOf(state, id) >= GRAND).length;
    return this.t(grand % FORMS_PER_CHEST ? 'nextForm' : 'nextForms');
  });

  protected wears(treasure: Treasure): boolean {
    return this.store.outfit(this.dragon())[treasure.slot] === treasure.id;
  }

  protected t(key: TreasureMessageKey, values: Record<string, string | number> = {}) {
    return treasureText(this.i.locale(), key, values);
  }
}
