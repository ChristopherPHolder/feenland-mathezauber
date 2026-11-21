import {
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { LocaleService } from '../../core/locale';
import { NgOptimizedImage } from '@angular/common';
import { Icon } from '@feenland/ui';
import { MarketSounds } from './market-sounds';
import { GOODS, GoodId, Item } from './market-levels';
import { capitalise, marketText, MarketMessageKey } from './market-messages';
import { EURO, formatMoney, total, Denomination } from './market-money';

export const SHOPPING_PURSE: readonly Denomination[] = [2000, 1000, 1000, 500, 200, 100, 100, 100];

@Component({
  selector: 'app-market-basket',
  templateUrl: './market-basket.html',
  styleUrls: ['./market-basket.css'],
  imports: [NgOptimizedImage, Icon],
})
export class MarketBasket {
  readonly checkout = output<readonly Item[]>();
  readonly leave = output();
  private readonly locale = inject(LocaleService).locale;
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  protected readonly budget = total(SHOPPING_PURSE);
  protected readonly goods: readonly Item[] = GOODS.map((good) => ({
    good: good.id,
    price: (good.id === 'apple' ? 2 : good.to) * EURO,
  }));
  protected readonly shelves = ['treatShelf', 'giftShelf', 'toyShelf'] as const;
  protected readonly shelf = signal<(typeof this.shelves)[number]>('treatShelf');
  private readonly stock: Record<(typeof this.shelves)[number], readonly GoodId[]> = {
    treatShelf: ['apple', 'cookie', 'cupcake', 'honey'],
    giftShelf: ['flower', 'ribbon', 'book', 'wand'],
    toyShelf: ['ball', 'teddy', 'kite', 'dragon'],
  };
  protected readonly onDisplay = computed(() =>
    this.stock[this.shelf()].map((id) => this.goods.find((item) => item.good === id)!),
  );
  private readonly sounds = inject(MarketSounds);
  private readonly basketArt = viewChild.required<ElementRef<HTMLImageElement>>('basketArt');
  protected readonly announcement = signal('');

  protected readonly selected = signal<readonly GoodId[]>([]);
  readonly items = computed(() => this.goods.filter((item) => this.selected().includes(item.good)));
  protected readonly total = computed(() =>
    this.items().reduce((sum, item) => sum + item.price, 0),
  );
  constructor() {
    afterRenderEffect(() => {
      this.heading().nativeElement.focus();
    });
  }

  protected t(key: MarketMessageKey, values: Record<string, string | number> = {}) {
    return marketText(this.locale(), key, values);
  }
  protected name(id: GoodId) {
    return this.t(`name${capitalise(id) as Capitalize<GoodId>}`);
  }
  protected money(amount: number) {
    return formatMoney(amount, this.locale());
  }
  protected toggle(id: GoodId, source?: HTMLImageElement) {
    const removing = this.selected().includes(id);
    this.selected.update((ids) => (removing ? ids.filter((entry) => entry !== id) : [...ids, id]));
    this.sounds.play(removing ? 'putBack' : 'coin');
    this.announcement.set(this.t(removing ? 'putBack' : 'bought', { good: this.name(id) }));
    if (source && !removing) this.toss(source);
  }

  protected putBack(id: GoodId, button: HTMLButtonElement) {
    const neighbour = button.nextElementSibling ?? button.previousElementSibling;
    if (neighbour instanceof HTMLButtonElement) neighbour.focus();
    else this.heading().nativeElement.focus();
    this.toggle(id);
  }

  private toss(source: HTMLImageElement) {
    if (!source.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const from = source.getBoundingClientRect();
    const to = this.basketArt().nativeElement.getBoundingClientRect();
    const dx = to.x + to.width / 2 - from.x - from.width / 2;
    const dy = to.y + to.height / 2 - from.y - from.height / 2;
    const toy = source.cloneNode() as HTMLImageElement;
    toy.removeAttribute('id');
    toy.setAttribute('aria-hidden', 'true');
    Object.assign(toy.style, {
      position: 'fixed',
      inset: 'auto',
      left: from.x + 'px',
      top: from.y + 'px',
      width: from.width + 'px',
      height: from.height + 'px',
      pointerEvents: 'none',
      zIndex: '20',
    });
    source.ownerDocument.body.append(toy);
    const flight = toy.animate(
      [
        { transform: 'translate(0,0) scale(1)' },
        { transform: `translate(${dx * 0.45}px,${dy * 0.25 - 36}px) rotate(-12deg) scale(.8)` },
        { transform: `translate(${dx}px,${dy}px) scale(.22)`, opacity: 0 },
      ],
      { duration: 470, easing: 'ease-in-out' },
    );
    flight.onfinish = flight.oncancel = () => toy.remove();
  }
}
