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
import { Hero } from '../../core/players/hero';
import { DOCUMENT, NgOptimizedImage, NgTemplateOutlet } from '@angular/common';
import { Icon } from '@feenland/ui';
import { MarketSounds } from './market-sounds';
import { GoodId, Item } from './market-levels';
import { capitalise, marketText, MarketMessageKey } from './market-messages';
import { formatMoney, total, Denomination } from './market-money';
import {
  checkErrand,
  Errand,
  ErrandId,
  ERRANDS,
  ErrandStickers,
  fits,
  FRIEND_EMOJI,
  LineState,
  PRESENT_FOR,
  shelfOf,
  SHELF_STOCK,
  ShelfId,
  SHELVES,
  shopPrice,
} from './market-errands';

export const SHOPPING_PURSE: readonly Denomination[] = [2000, 1000, 1000, 500, 200, 100, 100, 100];

/** A filled basket on its way to the till, with the purse that pays for it. */
export interface ShoppingTrip {
  readonly items: readonly Item[];
  readonly purse: readonly Denomination[];
  readonly errand: ErrandId | null;
}

/** No more than this many of one treat go in the basket. */
const MOST_OF_ONE = 9;

@Component({
  selector: 'app-market-basket',
  templateUrl: './market-basket.html',
  styleUrls: ['./market-basket.css'],
  imports: [NgOptimizedImage, NgTemplateOutlet, Icon],
})
export class MarketBasket {
  readonly checkout = output<ShoppingTrip>();
  readonly leave = output();
  private readonly locale = inject(LocaleService).locale;
  private readonly hero = inject(Hero).words;
  private readonly sounds = inject(MarketSounds);
  private readonly document = inject(DOCUMENT);
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');
  private readonly basketArt = viewChild<ElementRef<HTMLImageElement>>('basketArt');

  protected readonly errands = ERRANDS;
  protected readonly emoji = FRIEND_EMOJI;
  protected readonly stickers = inject(ErrandStickers).done;
  protected readonly ownBudget = total(SHOPPING_PURSE);
  /** The errand board first; then Olli's shelves for one errand or the child's own shopping. */
  protected readonly view = signal<'board' | 'shop'>('board');
  protected readonly errand = signal<Errand | null>(null);
  protected readonly budget = computed(() => total(this.errand()?.purse ?? SHOPPING_PURSE));

  protected readonly shelves = SHELVES;
  protected readonly shelf = signal<ShelfId>('treatShelf');
  protected readonly onDisplay = computed(() =>
    SHELF_STOCK[this.shelf()].map((good) => ({ good, price: shopPrice(good) })),
  );
  protected readonly announcement = signal('');

  /** Every treat in the basket, one entry each, in the order it went in. */
  protected readonly selected = signal<readonly GoodId[]>([]);
  /** The basket as the child sees it: each treat once, with how many. */
  protected readonly basket = computed(() =>
    [...new Set(this.selected())].map((good) => ({ good, count: this.countOf(good) })),
  );
  readonly items = computed<readonly Item[]>(() =>
    this.selected().map((good) => ({ good, price: shopPrice(good) })),
  );
  private readonly total = computed(() => this.items().reduce((sum, item) => sum + item.price, 0));
  protected readonly over = computed(() => this.total() > this.budget());
  protected readonly check = computed(() => {
    const errand = this.errand();
    return errand ? checkErrand(errand, this.selected()) : null;
  });
  protected readonly ready = computed(
    () => this.items().length > 0 && !this.over() && (this.check()?.complete ?? true),
  );
  /** What stands between the basket and the till, or that it is ready. It names the rule, never an amount. */
  protected readonly hint = computed(() => {
    const errand = this.errand();
    if (this.over())
      return errand ? this.t('errandOverPurse', { friend: errand.name }) : this.t('overBudget');
    const check = this.check();
    if (!errand || !check) return '';
    const extra = check.extras.at(-1);
    if (extra)
      return errand.lines.some((line) => fits(line, extra))
        ? this.t('errandTooMany', { good: this.name(extra) })
        : this.t('errandNotOnList', { good: this.name(extra), friend: errand.name });
    return check.complete ? this.t('errandReady') : '';
  });

  constructor() {
    afterRenderEffect(() => {
      this.heading()?.nativeElement.focus();
    });
  }

  protected t(key: MarketMessageKey, values: Record<string, string | number> = {}) {
    return marketText(this.locale(), this.hero(), key, values);
  }
  protected name(id: GoodId) {
    return this.t(`name${capitalise(id) as Capitalize<GoodId>}`);
  }
  protected money(amount: number) {
    return formatMoney(amount, this.locale());
  }
  protected purseOf(errand: Errand) {
    return total(errand.purse);
  }
  protected countOf(good: GoodId) {
    return this.selected().filter((entry) => entry === good).length;
  }
  /** The list with nothing ticked yet, for the errand cards. */
  protected plainList(errand: Errand) {
    return checkErrand(errand, []).lines;
  }
  /** A line's words: the treat's name, or the free choice it leaves. */
  protected lineName(state: LineState) {
    const line = state.line;
    if (line.kind === 'treat') return this.t('errandAnyTreat', { price: this.money(line.upTo) });
    if (line.kind === 'present') return this.t('errandPresent', { friend: PRESENT_FOR });
    return this.name(line.good);
  }
  protected lineLabel(state: LineState) {
    const values = { n: state.need, good: this.lineName(state), have: state.have };
    return this.t(state.done ? 'errandLineDone' : 'errandLineTodo', values);
  }

  protected choose(errand: Errand | null) {
    this.errand.set(errand);
    this.selected.set([]);
    this.announcement.set('');
    const first = errand?.lines.find((line) => line.kind === 'good');
    this.shelf.set(first?.kind === 'good' ? shelfOf(first.good) : 'treatShelf');
    this.view.set('shop');
  }

  /** From the shelves back to the errand board; from the board back to the levels. */
  protected back() {
    if (this.view() === 'board') return this.leave.emit();
    const left = this.errand()?.id ?? 'own';
    this.view.set('board');
    this.errand.set(null);
    this.selected.set([]);
    requestAnimationFrame(() => this.document.getElementById(`errand-${left}`)?.focus());
  }

  /** A tap on the shelf puts one more in the basket. */
  protected add(id: GoodId, source?: HTMLImageElement) {
    if (this.countOf(id) >= MOST_OF_ONE) return;
    this.selected.update((ids) => [...ids, id]);
    const count = this.countOf(id);
    this.sounds.play('basket', count);
    this.announcement.set(
      count > 1
        ? this.t('errandAdded', { good: this.name(id), n: count })
        : this.t('bought', { good: this.name(id) }),
    );
    if (source) this.toss(source);
  }

  /** A tap on the basket takes one back out. */
  protected takeOne(id: GoodId, button: HTMLButtonElement) {
    if (this.countOf(id) === 1) {
      const neighbour = button.nextElementSibling ?? button.previousElementSibling;
      if (neighbour instanceof HTMLButtonElement) neighbour.focus();
      else this.heading()?.nativeElement.focus();
    }
    this.selected.update((ids) => {
      const at = ids.lastIndexOf(id);
      return at < 0 ? ids : [...ids.slice(0, at), ...ids.slice(at + 1)];
    });
    const count = this.countOf(id);
    this.sounds.play('basketOut');
    const back = this.t('putBack', { good: this.name(id) });
    this.announcement.set(count ? `${back} ${this.t('errandInBasket', { n: count })}` : back);
  }

  protected pay() {
    if (!this.ready()) return;
    this.checkout.emit({
      items: this.items(),
      purse: this.errand()?.purse ?? SHOPPING_PURSE,
      errand: this.errand()?.id ?? null,
    });
  }

  private toss(source: HTMLImageElement) {
    const basket = this.basketArt()?.nativeElement;
    const view = this.document.defaultView;
    if (!basket || !source.animate || view?.matchMedia('(prefers-reduced-motion: reduce)').matches)
      return;
    const from = source.getBoundingClientRect();
    const to = basket.getBoundingClientRect();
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
    this.document.body.append(toy);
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
