import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, model, output } from '@angular/core';
import { DragonFace } from '@feenland/ui';
import { canMix, Dragon, DRAGONS, mixDragon, mixId } from '../../core/dragons/dragons';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { LocaleService } from '../../core/locale';
import { DragonPortraits } from '../../shared/dragon-portraits';
import { EggIcon } from '../../shared/egg-icon';
import { MixMessageKey, mixText } from './mix-messages';

/** The two dragons picked so far: who gives the body, and who the wings and tail. */
export interface Pair {
  readonly body: Dragon | null;
  readonly wings: Dragon | null;
}

export const NO_PAIR: Pair = { body: null, wings: null };

/** The egg a complete pair makes. */
export function pairEgg({ body, wings }: Pair): Dragon | null {
  return body && wings ? mixDragon(body, wings) : null;
}

/**
 * Picks two dragons for a mixed egg: the first tap gives the body, the second the wings and
 * tail. Dragons that would make nothing new with the first one are switched off.
 */
@Component({
  selector: 'app-mix-picker',
  imports: [DragonFace, EggIcon, NgTemplateOutlet],
  template: `
    <h2 tabindex="-1">{{ t('title') }}</h2>
    <div class="sum">
      <ng-container
        *ngTemplateOutlet="slot; context: { $implicit: pair().body, part: 'body', plain: '🐲' }"
      />
      <span class="sign" aria-hidden="true">+</span>
      <ng-container
        *ngTemplateOutlet="slot; context: { $implicit: pair().wings, part: 'wings', plain: '🪽' }"
      />
      <span class="sign" aria-hidden="true">=</span>
      <app-egg-icon class="egg" [class.is-made]="!!egg()" [dragon]="egg()" [warmth]="0" />
    </div>
    <p class="step" role="status">
      {{ t(egg() ? 'picked' : pair().body ? 'pickWings' : 'pickBody') }}
    </p>
    @if (egg(); as made) {
      <button class="button primary" type="button" (click)="lay.emit()">
        <app-egg-icon [dragon]="made" [warmth]="0" />{{ t('lay') }}
      </button>
    }
    <ul>
      @for (dragon of dragons; track dragon.id) {
        <li>
          <button
            class="pick"
            type="button"
            [class.is-night]="dragon.starlight"
            [class.is-known]="known(dragon)"
            [attr.aria-label]="
              known(dragon) ? t('known', { name: store.name(dragon) }) : store.name(dragon)
            "
            [attr.aria-pressed]="chosen(dragon)"
            [disabled]="!open(dragon)"
            (click)="pick(dragon)"
          >
            <ng-container *ngTemplateOutlet="face; context: { $implicit: dragon }" />
            @if (known(dragon)) {
              <span class="tick" aria-hidden="true">✓</span>
            }
          </button>
        </li>
      }
    </ul>
    <button class="button secondary" type="button" (click)="cancelled.emit()">
      {{ t('cancel') }}
    </button>

    <ng-template #slot let-dragon let-part="part" let-plain="plain">
      <button
        class="slot"
        type="button"
        [class.is-next]="next() === part"
        [disabled]="!dragon"
        [attr.aria-label]="
          dragon
            ? t('clear', { part: t(part), name: store.name(dragon) })
            : t('empty', { part: t(part) })
        "
        (click)="clear(part)"
      >
        @if (dragon) {
          <ng-container *ngTemplateOutlet="face; context: { $implicit: dragon }" />
        } @else {
          <span class="plain" aria-hidden="true">{{ plain }}</span>
        }
        <span class="part" aria-hidden="true">{{ t(part) }}</span>
      </button>
    </ng-template>
    <ng-template #face let-dragon>
      @if (portraits.pictures()[dragon.id]; as picture) {
        <img [src]="picture" width="256" height="256" alt="" />
      } @else {
        <ui-dragon-face [colors]="dragon" [form]="store.stage(dragon)" />
      }
    </ng-template>
  `,
  styleUrl: './mix-picker.css',
})
export class MixPicker {
  protected readonly store = inject(HatcheryStore);
  protected readonly portraits = inject(DragonPortraits);
  private readonly i = inject(LocaleService);
  /** The page shows the pair in the nest while it is being picked. */
  readonly pair = model<Pair>(NO_PAIR);
  readonly lay = output();
  readonly cancelled = output();
  protected readonly dragons = DRAGONS;
  protected readonly egg = computed(() => pairEgg(this.pair()));
  protected readonly next = computed(() => {
    const { body, wings } = this.pair();
    return body ? (wings ? null : 'wings') : 'body';
  });

  protected t(key: MixMessageKey, values: Record<string, string | number> = {}) {
    return mixText(this.i.locale(), key, values);
  }

  protected chosen({ id }: Dragon) {
    const { body, wings } = this.pair();
    return body?.id === id || wings?.id === id;
  }

  /** With the picked body, this dragon makes a mix that has hatched before. */
  protected known(dragon: Dragon) {
    const { body } = this.pair();
    return (
      !!body && canMix(body, dragon) && this.store.hatchery().mixes.includes(mixId(body, dragon))
    );
  }

  /** This dragon can be tapped: to take it, or to put it back. */
  protected open(dragon: Dragon) {
    const { body } = this.pair();
    if (!body) return this.partners(dragon).length > 0;
    return this.chosen(dragon) || (canMix(body, dragon) && !this.known(dragon));
  }

  /** The dragons that would still make something new with this one as the body. */
  private partners(body: Dragon) {
    const { mixes } = this.store.hatchery();
    return DRAGONS.filter((wings) => canMix(body, wings) && !mixes.includes(mixId(body, wings)));
  }

  protected pick(dragon: Dragon) {
    const { body, wings } = this.pair();
    if (body?.id === dragon.id) this.clear('body');
    else if (wings?.id === dragon.id) this.clear('wings');
    else if (body) this.pair.set({ body, wings: dragon });
    else this.pair.set({ body: dragon, wings: null });
  }

  /** Without a body the wings go back too: the pair is always picked in the same order. */
  protected clear(part: keyof Pair) {
    this.pair.update(({ body }) => (part === 'body' ? NO_PAIR : { body, wings: null }));
  }
}
