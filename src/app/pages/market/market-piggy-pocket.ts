import { Component, computed, inject, input, signal } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { Hero } from '../../core/players/hero';
import { MarketMoney } from './market-money-art';
import { Denomination, fewestCoins, formatMoney } from './market-money';
import { MarketPiggy, visitsKey } from './market-piggy';
import { MarketPiggyJar } from './market-piggy-jar';
import { piggyText, PiggyMessageKey, WISH_THE } from './market-piggy-messages';
import { MarketSounds } from './market-sounds';
import { jarFill, PiggyStore, STICKER_PRICE, STICKERS, visitsLeft, WISHES } from './piggy-store';

/**
 * The finish card's pocket money: the round's coins drop into the hero's piggy bank, and the
 * child chooses to save it all or spend one euro on a sticker. Both choices are fine; each
 * shows how far the wish then is, in visits.
 */
@Component({
  selector: 'app-market-piggy-pocket',
  imports: [MarketMoney, MarketPiggy, MarketPiggyJar],
  templateUrl: './market-piggy-pocket.html',
  styleUrls: ['./market-piggy-pocket.css'],
})
export class MarketPiggyPocket {
  /** Cents this round put into the piggy bank. */
  readonly earned = input.required<number>();

  protected readonly store = inject(PiggyStore);
  private readonly locale = inject(LocaleService).locale;
  private readonly hero = inject(Hero).words;
  private readonly sounds = inject(MarketSounds, { optional: true });
  protected readonly choice = signal<'open' | 'save' | 'spend'>('open');
  protected readonly stickerPrice = STICKER_PRICE;
  protected readonly coins = computed<Denomination[]>(
    () => fewestCoins(this.earned(), [200, 100]) ?? [],
  );
  protected readonly fill = computed(() =>
    jarFill(this.store.saved(), this.store.wish()?.price ?? WISHES[0].price),
  );
  /** Visits to the wish if the hero saves it all, and if they buy a sticker. */
  protected readonly ifSave = computed(() => this.visits(this.store.saved()));
  protected readonly ifSpend = computed(() => this.visits(this.store.saved() - STICKER_PRICE));
  protected readonly sticker = computed(
    () => STICKERS[(this.store.stickers() - 1 + STICKERS.length) % STICKERS.length],
  );

  protected t(key: PiggyMessageKey, values: Record<string, string | number> = {}) {
    return piggyText(this.locale(), this.hero(), key, values);
  }
  protected money(cents: number) {
    return formatMoney(cents, this.locale());
  }
  protected visitsText(n: number) {
    return this.t(visitsKey(n), { n });
  }
  protected wishName() {
    const wish = this.store.wish();
    return wish ? this.t(WISH_THE[wish.id]) : '';
  }

  protected choose(choice: 'save' | 'spend') {
    if (this.choice() !== 'open') return;
    if (choice === 'spend' && !this.store.buySticker()) return;
    this.choice.set(choice);
    this.sounds?.play(choice === 'spend' ? 'chime' : 'piggy');
  }

  private visits(saved: number) {
    const wish = this.store.wish();
    return wish ? visitsLeft(saved, wish.price) : 0;
  }
}
