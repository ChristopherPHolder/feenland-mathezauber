import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { valleyCardText } from '../../core/valley/valley-card';
import { ValleyEmblem } from '../../shared/valley-emblem';
import { LocaleService } from '../../core/locale';
import { DragonFace, Icon } from '@feenland/ui';
import { DragonPortraits } from '../../shared/dragon-portraits';
import {
  DAY_DRAGONS,
  Dragon,
  GRAND,
  hasDragon,
  STAGES,
  STARLIGHT_DRAGONS,
  starlightAwake,
  TOTAL_MIXES,
} from '../../core/dragons/dragons';
import { Treasure, treasureById, TreasureId } from '../../core/dragons/treasures';
import { EggIcon } from '../../shared/egg-icon';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { HatcheryMessageKey, hatcheryText } from '../../core/dragons/hatchery-messages';
import type { NestFrame } from './hatchery-world';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { ProgressService } from '../../core/progress';
import { ChestIcon } from './chest-icon';
import { MixMessageKey, mixText } from './mix-messages';
import { MixPicker, NO_PAIR, Pair, pairEgg } from './mix-picker';
import { TreasureMessageKey, treasureText } from './treasure-messages';
import { TreasureShelf } from './treasure-shelf';

/** Taps that crack a ready egg or a treasure chest open, or help a ready dragon evolve. */
export const CRACK_TAPS = 3;

/** The Dragon Duels in the order they are played, by level number; a spec keeps it in step. */
export const DUEL_ORDER = [1, 2, 9, 3, 10, 4, 5, 11, 6, 12, 13, 14, 7, 8, 15, 16, 17, 18, 19, 20];

/**
 * What the panel shows: the egg (or the dragon getting ready to evolve), a hatch, a dragon from
 * the book, a dragon that has just evolved, an open treasure chest, or two dragons being mixed
 * into a new egg. A chest waiting to be opened
 * comes before the egg at home.
 */
type View = 'home' | 'reveal' | 'dragon' | 'grew' | 'treasure' | 'mix';

/**
 * The hatchery: the egg in its nest, warmed by newly earned level stars. A ready egg
 * cracks open after a few taps, and the dragon book keeps every dragon found. Once the book is
 * complete, the same answers help one dragon at a time evolve, from its baby form into a young
 * form and then its final form, each with its own body and name. Along the way there are treasure
 * chests with things for the dragons to wear. A complete book also lets the child mix two dragons
 * into a new egg, again and again.
 */
@Component({
  selector: 'app-hatchery',
  imports: [
    NgTemplateOutlet,
    RouterLink,
    ValleyEmblem,
    Icon,
    EggIcon,
    ChestIcon,
    DragonFace,
    ThreeStage,
    TreasureShelf,
    MixPicker,
  ],
  templateUrl: './hatchery.html',
  styleUrl: './hatchery.css',
})
export class Hatchery {
  protected readonly store = inject(HatcheryStore);
  protected readonly portraits = inject(DragonPortraits);
  protected readonly i = inject(LocaleService);
  protected readonly valleyText = valleyCardText;
  private readonly progress = inject(ProgressService);
  protected readonly dayDragons = DAY_DRAGONS;
  protected readonly starlightDragons = STARLIGHT_DRAGONS;
  protected readonly totalDragons = DAY_DRAGONS.length + STARLIGHT_DRAGONS.length;
  protected readonly totalMixes = TOTAL_MIXES;
  protected readonly grand = GRAND;
  protected readonly stageDots = STAGES.map((_, index) => index);
  protected readonly view = signal<View>('home');
  protected readonly shown = signal<Dragon | null>(null);
  protected readonly isNew = signal(true);
  protected readonly cracks = signal(0);
  /** What the chest just opened held. */
  protected readonly treasure = signal<TreasureId | null>(null);
  /** The two dragons picked for the next mixed egg. */
  protected readonly pair = signal<Pair>(NO_PAIR);
  private readonly hatches = signal(0);
  private readonly growths = signal(0);
  /** The form the dragon in the 'grew' view has just reached, and its name before. */
  protected readonly grewTo = signal(0);
  private readonly grewFrom = signal('');
  protected readonly cheers = signal(0);
  /** Pets given this visit: the hint to pet the dragon goes once the child has found it. */
  protected readonly pets = signal(0);
  /** One burst of hearts per pet: a new key restarts the animation on every tap. */
  protected readonly hearts = computed(() => (this.pets() ? [{ pet: this.pets() }] : []));
  protected readonly announcement = signal('');
  private readonly heading = viewChild<ElementRef<HTMLElement>>('dragonHeading');
  private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');

  protected readonly awake = computed(() => starlightAwake(this.store.hatchery()));
  protected readonly found = computed(() => this.store.hatchery().hatched.length);
  /** How full the egg's warmth or the dragon's way to its next form is, from 0 to 1. */
  protected readonly fill = computed(() =>
    this.store.needed() ? this.store.progress() / this.store.needed() : 1,
  );
  /**
   * With the book complete, the nest holds the dragon evolving next (or the favourite once every
   * dragon is in its final form).
   */
  protected readonly homeDragon = computed(() =>
    this.store.hatching() ? null : (this.store.raising() ?? this.store.favorite() ?? null),
  );
  /** The child can make a mixed egg: the book is complete and the nest has none yet. */
  protected readonly canMix = computed(
    () =>
      this.store.growing() &&
      !this.store.hatchery().nest &&
      this.store.mixes().length < TOTAL_MIXES,
  );
  /** A treasure chest waits in the nest; it is opened before the egg or dragon gets its turn. */
  protected readonly chestHome = computed(() => this.view() === 'home' && this.store.chests() > 0);
  /** The nest asks for taps: a chest to open, an egg to crack or a dragon to help evolve. */
  protected readonly tappable = computed(
    () => this.chestHome() || (this.view() === 'home' && this.store.ready()),
  );
  protected readonly frame = computed<NestFrame>(() => {
    const home = this.view() === 'home';
    const chest = this.chestHome() || this.view() === 'treasure';
    // While mixing, the nest shows the first dragon picked and then the egg the two make.
    const mixing = this.view() === 'mix';
    const mixed = mixing ? pairEgg(this.pair()) : null;
    const guest = mixing
      ? (this.pair().body ?? this.store.favorite() ?? null)
      : home
        ? this.homeDragon()
        : this.shown();
    const dragon = chest || mixed ? null : guest;
    return {
      view: this.chestHome() ? 'chest' : chest ? 'treasure' : dragon ? 'dragon' : 'egg',
      egg: mixed ?? this.store.egg(),
      warmth: home ? this.fill() : 0,
      ready: this.tappable(),
      cracks: this.cracks(),
      dragon,
      stage: dragon ? this.store.stage(dragon) : 0,
      outfit: dragon ? this.store.outfit(dragon) : {},
      treasure: this.treasure(),
      hatches: this.hatches(),
      growths: this.growths(),
      cheers: this.cheers(),
    };
  });
  /** The dragon in the nest can be petted, unless it is waiting for taps to evolve. */
  protected readonly petting = computed(() => !!this.frame().dragon && !this.tappable());
  /** Who a treasure from the shelf is for: the dragon in the nest, else the favourite. */
  protected readonly dressing = computed(
    () => this.frame().dragon ?? this.store.favorite() ?? null,
  );
  /** The first duel not won yet, so a dragon taken to Duels picks up where the child left off. */
  protected readonly duelLink = computed(() => {
    const done = this.progress.progress().completed ?? [];
    const level = DUEL_ORDER.map((stage) => `dragon-duel-${stage}`).find(
      (id) => !done.includes(id),
    );
    return ['/adventure', level ?? 'dragon-duel-1'];
  });
  /** Three.js only downloads when the hatchery opens. */
  protected readonly loadWorld = earlyWorld<NestFrame>(() =>
    import('./hatchery-world').then((m) => m.HatcheryWorld),
  );
  protected readonly tapHint = computed(() => {
    const left = CRACK_TAPS - this.cracks();
    const dragon = this.homeDragon();
    if (this.cracks() === 0 && this.chestHome()) return this.w('tapChest');
    if (this.cracks() === 0)
      return dragon ? this.t('tapDragon', { name: this.name(dragon) }) : this.t('tapEgg');
    return left === 1 ? this.t('tapLast') : this.t('tapsLeft', { n: left });
  });
  protected readonly tapLabel = computed(() => {
    const dragon = this.homeDragon();
    const n = CRACK_TAPS - this.cracks();
    if (this.chestHome()) return this.w('chestLabel', { n });
    return dragon
      ? this.t('growLabel', { name: this.name(dragon), n })
      : this.t('crackLabel', { n });
  });

  constructor() {
    this.portraits.load();
    this.portraits.loadTreasures();
  }

  protected t(key: HatcheryMessageKey, values: Record<string, string | number> = {}) {
    return hatcheryText(this.i.locale(), key, values);
  }

  /** The treasures' own texts. */
  protected w(key: TreasureMessageKey, values: Record<string, string | number> = {}) {
    return treasureText(this.i.locale(), key, values);
  }

  /** The texts for mixing eggs. */
  protected m(key: MixMessageKey, values: Record<string, string | number> = {}) {
    return mixText(this.i.locale(), key, values);
  }

  protected treasureEmoji() {
    return treasureById(this.treasure())?.emoji ?? '';
  }

  protected n(value: number) {
    return this.i.format(value);
  }

  protected name(dragon: Dragon) {
    return this.store.name(dragon);
  }

  /** "Ember + Puff": who a mixed dragon takes after. */
  protected parents({ mix }: Dragon) {
    return mix ? this.m('parents', { body: this.name(mix.body), wings: this.name(mix.wings) }) : '';
  }

  protected meet(dragon: Dragon) {
    if (dragon.mix)
      return this.m('meet', {
        name: this.name(dragon),
        body: this.name(dragon.mix.body),
        wings: this.name(dragon.mix.wings),
      });
    return this.t('meet', { name: this.name(dragon), element: this.t(dragon.element) });
  }

  protected stageName(dragon: Dragon) {
    return this.t(STAGES[this.store.stage(dragon)]);
  }

  protected isFound(dragon: Dragon) {
    return hasDragon(this.store.hatchery(), dragon.id);
  }

  /**
   * A tap on a ready egg cracks it, rattles a chest or nudges a ready dragon; the last tap opens
   * it or helps the dragon evolve.
   */
  protected tap() {
    if (!this.tappable()) return;
    const cracks = this.cracks() + 1;
    if (cracks < CRACK_TAPS) {
      this.cracks.set(cracks);
      return;
    }
    if (this.chestHome()) this.openChest();
    else if (this.store.hatching()) this.hatch();
    else this.evolve();
  }

  /** Two dragons to pick for a new egg, next to the nest. */
  protected openMix() {
    this.pair.set(NO_PAIR);
    this.cracks.set(0);
    this.view.set('mix');
    this.focusHeading();
  }

  /** The egg the two dragons make goes into the nest. */
  protected lay() {
    const { body, wings } = this.pair();
    if (!body || !wings) return;
    this.store.mix(body, wings);
    this.backHome();
    this.announcement.set(this.m('laid'));
    this.scrollToNest();
  }

  private openChest() {
    const result = this.store.openChest();
    if (!result) return;
    this.cracks.set(0);
    this.treasure.set(result.treasure.id);
    this.view.set('treasure');
    this.announcement.set(`${this.w('found')} ${this.w(result.treasure.id)}`);
    this.focusHeading();
  }

  /** Straight from the chest onto the favourite. */
  protected putOn() {
    const dragon = this.store.favorite();
    const treasure = treasureById(this.treasure());
    if (!dragon || !treasure) return;
    if (this.store.outfit(dragon)[treasure.slot] !== treasure.id)
      this.store.wear(dragon.id, treasure.id);
    this.show(dragon);
    this.announcement.set(
      this.w('wears', { name: this.name(dragon), treasure: this.w(treasure.id) }),
    );
    this.focusHeading();
  }

  /** A tap on a treasure in the shelf: the dragon in the nest puts it on or takes it off. */
  protected wear(treasure: Treasure) {
    const dragon = this.dressing();
    if (!dragon) return;
    this.store.wear(dragon.id, treasure.id);
    const on = this.store.outfit(dragon)[treasure.slot] === treasure.id;
    if (this.frame().dragon) this.cheers.update((count) => count + 1);
    else this.show(dragon);
    this.scrollToNest();
    this.announcement.set(
      this.w(on ? 'wears' : 'takenOff', {
        name: this.name(dragon),
        treasure: this.w(treasure.id),
      }),
    );
  }

  private hatch() {
    const result = this.store.hatch();
    if (!result) return;
    this.cracks.set(0);
    this.isNew.set(result.isNew);
    this.shown.set(result.dragon);
    this.hatches.update((count) => count + 1);
    this.view.set('reveal');
    this.announcement.set(
      `${this.t(result.isNew ? 'newDragon' : 'oldFriend')} ${this.meet(result.dragon)}`,
    );
    this.focusHeading();
  }

  private evolve() {
    const before = this.store.raising();
    const from = before ? this.name(before) : '';
    const result = this.store.evolve();
    if (!result) return;
    this.grewFrom.set(from);
    this.cracks.set(0);
    this.shown.set(result.dragon);
    this.grewTo.set(result.stage);
    this.growths.update((count) => count + 1);
    this.view.set('grew');
    this.announcement.set(`${this.t('grewUp')} ${this.grewText()}`);
    this.focusHeading();
  }

  /** What the dragon evolved into, and who is next once it reaches its final form. */
  protected grewText() {
    const dragon = this.shown();
    if (!dragon) return '';
    const grew = this.t('evolved', { old: this.grewFrom(), name: this.name(dragon) });
    const next = this.store.raising();
    return this.grewTo() >= GRAND && next
      ? `${grew} ${this.t('nextRaise', { name: this.name(next) })}`
      : grew;
  }

  /**
   * Let the panel render the dragon, then take focus to its name. The nest stays in view, because
   * that is where it happens; where the panel does not fit below it, the nest moves to the top.
   */
  private focusHeading() {
    setTimeout(() => {
      const panel = this.panel()?.nativeElement;
      const heading = this.heading()?.nativeElement ?? panel?.querySelector<HTMLElement>('h2');
      heading?.focus({ preventScroll: true });
      const view = panel?.ownerDocument.defaultView;
      const below = !!view && panel!.getBoundingClientRect().bottom > view.innerHeight;
      this.scrollToNest(below ? 'start' : 'nearest');
    }, 0);
  }

  protected show(dragon: Dragon) {
    if (!this.isFound(dragon)) return;
    this.shown.set(dragon);
    this.view.set('dragon');
    this.cracks.set(0);
    this.cheers.update((count) => count + 1);
    this.scrollToNest();
  }

  /** The nest may be scrolled away while picking from the book or the shelf; bring it back. */
  private scrollToNest(block: ScrollLogicalPosition = 'nearest') {
    const stage = this.stage()?.nativeElement;
    const calm = stage?.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)');
    stage?.scrollIntoView?.({ behavior: calm?.matches ? 'auto' : 'smooth', block });
  }

  /** A tap on the dragon in the nest: it hops and sparkles with joy. */
  protected pet() {
    const dragon = this.frame().dragon;
    if (!dragon || !this.petting()) return;
    this.pets.update((count) => count + 1);
    this.cheers.update((count) => count + 1);
    this.announcement.set(this.t('petted', { name: this.name(dragon) }));
  }

  protected favorite(dragon: Dragon) {
    this.store.choose(dragon.id);
    this.cheers.update((count) => count + 1);
    this.announcement.set(this.t('isFavorite', { name: this.name(dragon) }));
  }

  protected raise(dragon: Dragon) {
    this.store.raise(dragon.id);
    this.cheers.update((count) => count + 1);
    this.announcement.set(this.t('isRaising', { name: this.name(dragon) }));
  }

  protected backHome() {
    this.view.set('home');
    this.shown.set(null);
    this.cracks.set(0);
  }
}
