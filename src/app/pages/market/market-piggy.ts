import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Avatar, NumberPad } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { Hero } from '../../core/players/hero';
import { formatMoney } from './market-money';
import { piggyText, PiggyMessageKey, WISH_NAME, WISH_THE } from './market-piggy-messages';
import { MarketPiggyJar } from './market-piggy-jar';
import { MarketSounds } from './market-sounds';
import {
  jarFill,
  PiggyStore,
  STICKERS,
  visitsLeft,
  Wish,
  WISHES,
  wishFor,
  WishId,
} from './piggy-store';
import { AvatarPicturePipe } from '../../shared/three/hero/avatar-picture.pipe';

type View = 'bank' | 'pick' | 'unwrap';

/** "About 3 more visits": how a wish's distance is shown, never as the amount still missing. */
export function visitsKey(n: number): PiggyMessageKey {
  return n <= 0 ? 'piggyReady' : n === 1 ? 'piggyVisitsOne' : 'piggyVisits';
}

/**
 * The hero's piggy bank: a chip that shows the jar and opens the piggy bank screen. There the
 * child picks a wish, sees the jar fill and the visits still to go, can work out "how much
 * more?" for a bonus sticker, and unwraps the wish once the jar holds enough.
 */
@Component({
  selector: 'app-market-piggy',
  imports: [AvatarPicturePipe, Avatar, MarketPiggyJar, NumberPad],
  templateUrl: './market-piggy.html',
  styleUrls: ['./market-piggy.css'],
})
export class MarketPiggy {
  protected readonly store = inject(PiggyStore);
  private readonly locale = inject(LocaleService).locale;
  private readonly hero = inject(Hero).words;
  /** Whose piggy bank it is: the player's avatar beside the title. */
  protected readonly avatar = inject(Hero).avatar;
  private readonly sounds = inject(MarketSounds, { optional: true });
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');

  protected readonly wishes = WISHES;
  protected readonly view = signal<View>('bank');
  protected readonly asking = signal(false);
  protected readonly typed = signal('');
  protected readonly status = signal<PiggyMessageKey | null>(null);
  /** The wish just unwrapped, while the present is open. */
  protected readonly unwrapped = signal<Wish | null>(null);

  protected readonly fill = computed(() =>
    jarFill(this.store.saved(), this.store.wish()?.price ?? WISHES[0].price),
  );
  protected readonly visits = computed(() => this.store.visits());
  protected readonly visitDots = computed(() =>
    Array.from({ length: Math.min(this.visits(), 10) }, (_, index) => index),
  );
  protected readonly stickerSlots = computed(() =>
    Array.from({ length: Math.max(STICKERS.length, this.store.stickers()) }, (_, index) => ({
      index,
      art: index < this.store.stickers() ? STICKERS[index % STICKERS.length] : null,
    })).slice(0, STICKERS.length),
  );
  protected readonly bookSlots = computed(() =>
    WISHES.map((wish) => ({ ...wish, owned: this.store.book().includes(wish.id) })),
  );
  protected readonly jarLabel = computed(() => {
    const wish = this.store.wish();
    const saved = this.money(this.store.saved());
    return wish
      ? this.t('piggyJar', { saved, name: this.name(wish.id), price: this.money(wish.price) })
      : this.t('piggyJarEmpty', { saved });
  });

  protected t(key: PiggyMessageKey, values: Record<string, string | number> = {}) {
    return piggyText(this.locale(), this.hero(), key, values);
  }
  protected money(cents: number) {
    return formatMoney(cents, this.locale());
  }
  protected name(id: WishId) {
    return this.t(WISH_NAME[id]);
  }
  protected theName(id: WishId) {
    return this.t(WISH_THE[id]);
  }
  protected visitsText(n: number) {
    return this.t(visitsKey(n), { n });
  }
  protected projected(id: WishId) {
    return visitsLeft(this.store.saved(), wishFor(id).price);
  }

  /** Opens the piggy bank: on the wish list when there is no wish yet. */
  open() {
    this.view.set(this.store.wish() ? 'bank' : 'pick');
    this.resetAsk();
    this.unwrapped.set(null);
    const dialog = this.dialog().nativeElement;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    this.focusHeading();
  }

  protected close() {
    const dialog = this.dialog().nativeElement;
    if (typeof dialog.close === 'function') dialog.close();
    else {
      dialog.removeAttribute('open');
      this.closed();
    }
  }

  protected closed() {
    this.resetAsk();
    this.unwrapped.set(null);
  }

  protected show(view: View) {
    this.view.set(view);
    this.resetAsk();
    this.focusHeading();
  }

  protected pick(id: WishId) {
    this.store.pickWish(id);
    this.sounds?.play('chime');
    this.show('bank');
  }

  protected startAsk() {
    this.asking.set(true);
    this.typed.set('');
    this.status.set(null);
  }

  protected typeDigit(digit: number) {
    this.typed.update((typed) =>
      typed.length >= 2 ? typed : (typed + digit).replace(/^0+(?=\d)/, ''),
    );
  }

  protected erase() {
    this.typed.update((typed) => typed.slice(0, -1));
  }

  /** Wrong answers name the rule; the amount itself is never shown. */
  protected submit() {
    if (!this.typed()) return;
    const { result, bonus } = this.store.answerMore(Number(this.typed()));
    this.typed.set('');
    if (result === 'ok') {
      this.asking.set(false);
      this.status.set(bonus ? 'piggyRight' : 'piggyRightAgain');
      this.sounds?.play('chime', 2);
      return;
    }
    this.status.set(
      result === 'price'
        ? 'piggyMorePrice'
        : result === 'saved'
          ? 'piggyMoreSaved'
          : 'piggyMoreOff',
    );
    this.sounds?.play('nope');
  }

  /** The present opens: the wish leaves the piggy bank for the hero's wish book. */
  protected unwrap() {
    const wish = this.store.unwrap();
    if (!wish) return;
    this.unwrapped.set(wish);
    this.sounds?.play('win');
  }

  private resetAsk() {
    this.asking.set(false);
    this.typed.set('');
    this.status.set(null);
  }

  private focusHeading() {
    requestAnimationFrame(() => this.heading()?.nativeElement.focus());
  }
}
