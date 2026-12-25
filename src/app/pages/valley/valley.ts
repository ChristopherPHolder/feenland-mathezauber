import {
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { DragonFace, Icon } from '@feenland/ui';
import { Dragon, dragonById, DRAGONS } from '../../core/dragons/dragons';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { LocaleService } from '../../core/locale';
import { ProgressService } from '../../core/progress';
import { LandId, landOf, priceOf, ThingId } from '../../core/valley/lands';
import {
  canPlant,
  creatureOf,
  FriendId,
  isGolden,
  patchesOf,
  Wish,
  wishes,
} from '../../core/valley/valley';
import { TripStore } from '../../core/valley/trip-store';
import { ValleyStore } from '../../core/valley/valley-store';
import { DragonPortraits } from '../../shared/dragon-portraits';
import { GameHeader } from '../../shared/game-header';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { tripText } from './trip-messages';
import { TripPanel } from './trip-panel';
import type { ValleyEvent, ValleyFrame } from './valley-frame';
import {
  DRAGON_HOMES,
  GLOBE_SPOT,
  goldenHome,
  HOMES,
  LANDING,
  NICE_ORDER,
  PATCH_SPOTS,
  project,
  Spot,
  VALLEY_ASPECT,
} from './valley-layout';
import { ValleyMessageKey, valleyText } from './valley-messages';
import { ValleyPicture } from './valley-picture';
import { ValleyPictures } from './valley-pictures';
import { ValleySounds } from './valley-sounds';

/** How many wishes show at once: a child sees them all without scrolling. */
const WISHES = 3;
/** How near a tap has to be to somebody to pet them, in heights of the picture. */
const REACH = 0.11;

type Panel = 'wishes' | 'album' | 'trips' | { readonly met: FriendId };

const share = (spot: Spot) => {
  const { x, y } = project(spot);
  return { left: x * 100, top: y * 100 };
};

/**
 * The Dragon Valley: new level stars are seeds, seeds buy things to plant, and whoever likes what
 * grows moves in for good. The wishes show what each friend still misses; a tap on it plants it.
 * Or tap a patch of earth and choose. The 3D valley only draws; every patch is a button over it.
 */
@Component({
  selector: 'app-valley',
  imports: [DragonFace, GameHeader, Icon, RouterLink, ThreeStage, TripPanel, ValleyPicture],
  templateUrl: './valley.html',
  styleUrl: './valley.css',
  providers: [ValleySounds],
})
export class ValleyPage {
  protected readonly store = inject(ValleyStore);
  protected readonly sounds = inject(ValleySounds);
  protected readonly trips = inject(TripStore);
  protected readonly portraits = inject(DragonPortraits);
  private readonly hatchery = inject(HatcheryStore);
  private readonly i = inject(LocaleService);
  protected readonly land = signal<LandId>('meadow');
  protected readonly panel = signal<Panel>('wishes');
  /** The patch the child has tapped. */
  protected readonly selected = signal<number | null>(null);
  protected readonly moving = signal(false);
  /** The last thing the seeds did not reach for: its price shakes. */
  protected readonly missed = signal<{ readonly n: number; readonly thing: ThingId } | null>(null);
  protected readonly notice = signal('');
  private readonly event = signal<ValleyEvent | null>(null);
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');
  private readonly stage = viewChild.required(ThreeStage);
  private readonly tripPanel = viewChild(TripPanel);
  protected readonly landing = share(LANDING);
  /** The 3D valley draws the things; until then the buttons show their pictures. */
  protected readonly is3d = computed(() => this.stage().ready());

  protected readonly patches = computed(() => patchesOf(this.store.valley(), this.land()));
  protected readonly spots = PATCH_SPOTS.map(share);
  protected readonly things = computed(() =>
    landOf(this.land()).things.map(({ id }) => id as ThingId),
  );
  private readonly allWishes = computed(() => wishes(this.store.valley(), this.land()));
  /** Whoever waits to be found comes first, then the ones that need least. */
  protected readonly wishes = computed(() => this.allWishes().slice(0, WISHES));
  protected readonly waiting = computed(() =>
    this.allWishes()
      .filter((wish) => wish.waiting)
      .map((wish) => ({ friend: wish.friend, ...share(this.home(wish.friend)) })),
  );
  protected readonly friends = computed(() => {
    this.store.valley();
    return this.store.friendsIn(this.land());
  });
  protected readonly landTotal = computed(() => landOf(this.land()).creatures.length * 2);
  protected readonly unknown = computed(() =>
    Array.from({ length: this.landTotal() - this.friends().length }, (_, index) => index),
  );
  protected readonly planted = computed(() => {
    const selected = this.selected();
    return selected === null ? null : this.patches()[selected]!;
  });
  protected readonly met = computed(() => {
    const panel = this.panel();
    return typeof panel === 'string' ? null : panel.met;
  });
  private look(dragon: Dragon) {
    return {
      dragon,
      stage: this.hatchery.stage(dragon),
      outfit: this.hatchery.outfit(dragon),
    };
  }
  private readonly traveller = computed(() => {
    const dragon = dragonById(this.trips.out()?.dragon ?? null);
    return dragon ? { ...this.look(dragon), back: this.trips.back() } : null;
  });
  /**
   * The favourite, the last one back from a trip, the newest mixed ones and then the book's: up
   * to three visit the valley. Whoever is on a trip is missing.
   */
  protected readonly dragons = computed(() => {
    const favorite = this.hatchery.favorite();
    const { hatched } = this.hatchery.hatchery();
    const all = [
      ...[favorite, dragonById(this.trips.cards()[0]?.dragon ?? null)].filter((one) => !!one),
      ...this.hatchery.mixes(),
      ...DRAGONS.filter(({ id }) => hatched.includes(id)).reverse(),
    ];
    return [...new Map(all.map((dragon) => [dragon.id, dragon])).values()]
      .filter(({ id }) => id !== this.trips.out()?.dragon)
      .slice(0, DRAGON_HOMES.length)
      .map((dragon) => this.look(dragon));
  });
  protected readonly canTravel = computed(() => this.hatchery.found() > 0);
  protected readonly frame = computed<ValleyFrame>(() => ({
    land: this.land(),
    patches: this.patches(),
    selected: this.selected(),
    friends: this.friends(),
    waiting: this.waiting().map(({ friend }) => friend),
    dragons: this.dragons(),
    traveller: this.traveller(),
    globe: this.trips.globe(),
    event: this.event(),
  }));
  protected readonly loadWorld = earlyWorld<ValleyFrame>(() =>
    import('./valley-world').then((m) => m.ValleyWorld),
  );

  constructor() {
    this.store.open(inject(ProgressService).totalStars());
    inject(ValleyPictures).load(this.land());
  }

  protected t(key: ValleyMessageKey, values: Record<string, string | number> = {}) {
    return valleyText(this.i.locale(), key, values);
  }
  protected n(value: number) {
    return this.i.format(value);
  }
  protected seedText() {
    const seeds = this.store.seeds();
    return seeds === 1 ? this.t('seedOne') : this.t('seeds', { n: this.n(seeds) });
  }
  protected dragonName(dragon: Dragon) {
    return this.hatchery.name(dragon);
  }
  protected friendName(friend: FriendId) {
    const name = this.t(creatureOf(friend));
    return isGolden(friend) ? this.t('golden', { name }) : name;
  }
  protected wishText({ golden, creature }: Wish) {
    return golden ? this.t('goldFor', { name: this.t(creature) }) : this.t('wishFor');
  }
  protected price(thing: ThingId) {
    return priceOf(thing);
  }
  protected stored(thing: ThingId) {
    return this.store.valley().box[thing] ?? 0;
  }
  protected affordable(thing: ThingId) {
    return canPlant(this.store.valley(), thing);
  }
  protected plantLabel(thing: ThingId) {
    return this.stored(thing)
      ? this.t('plantFree', { thing: this.t(thing) })
      : this.t('plantThing', { thing: this.t(thing), price: priceOf(thing) });
  }
  protected patchLabel(patch: number) {
    const thing = this.patches()[patch];
    return thing
      ? this.t('patchHas', { thing: this.t(thing), n: patch + 1 })
      : this.t('patchFree', { n: patch + 1 });
  }

  /** A patch: choose what grows there, look at what does, or put down what is being moved. */
  protected tapPatch(patch: number) {
    const from = this.selected();
    if (this.moving() && from !== null && from !== patch) {
      const thing = this.patches()[from]!;
      this.store.move(this.land(), from, patch);
      this.close();
      this.happen('plant', patch);
      this.sounds.play('plant', patch);
      this.notice.set(this.t('moved', { thing: this.t(thing) }));
      return;
    }
    this.moving.set(false);
    this.notice.set('');
    this.panel.set('wishes');
    this.selected.set(from === patch ? null : patch);
    this.sounds.play('tap');
  }

  /** Plants on the patch that is open, or on the nicest free one. */
  protected plant(thing: ThingId) {
    const selected = this.selected();
    const free = NICE_ORDER.find((patch) => !this.patches()[patch]);
    const patch = selected ?? free;
    if (patch === undefined) {
      this.notice.set(this.t('full'));
      this.sounds.play('miss');
      return;
    }
    const before = this.waiting().length;
    if (!this.store.plant(this.land(), patch, thing)) {
      const missing = priceOf(thing) - this.store.seeds();
      this.missed.update((last) => ({ n: (last?.n ?? 0) + 1, thing }));
      this.notice.set(
        this.t(missing === 1 ? 'shortOne' : 'short', { n: missing, thing: this.t(thing) }),
      );
      this.sounds.play('miss');
      return;
    }
    this.close();
    this.happen('plant', patch);
    this.sounds.play('plant', patch);
    this.notice.set(this.t('planted', { thing: this.t(thing) }));
    if (this.waiting().length > before) this.sounds.play('rustle', 0, 0.8);
    this.focusHeading();
  }

  protected startMove() {
    this.moving.set(true);
    this.notice.set(this.t('moveHint'));
    this.sounds.play('tap');
  }

  protected putAway() {
    const patch = this.selected();
    const thing = this.planted();
    if (patch === null || !thing) return;
    this.store.putAway(this.land(), patch);
    this.close();
    this.sounds.play('away');
    this.notice.set(this.t('putAway', { thing: this.t(thing) }));
    this.focusHeading();
  }

  /** The dark shape steps out: a new friend. */
  protected find(friend: FriendId) {
    if (!this.store.welcome(this.land(), friend)) return;
    this.close();
    this.panel.set({ met: friend });
    this.happen('meet', friend);
    this.sounds.play('meet');
    this.notice.set(this.t('lives', { name: this.friendName(friend) }));
    this.focusHeading();
  }

  protected close() {
    this.selected.set(null);
    this.moving.set(false);
    this.missed.set(null);
    this.notice.set('');
    this.panel.set('wishes');
  }

  protected toggle(panel: 'album' | 'trips') {
    this.portraits.load();
    const open = this.panel() === panel;
    this.close();
    if (!open) this.panel.set(panel);
    this.sounds.play('tap');
    this.focusHeading();
  }

  /** The dragon that has landed is tapped: its postcard opens. */
  protected openPostcard() {
    this.close();
    this.panel.set('trips');
    setTimeout(() => this.tripPanel()?.open(), 0);
  }
  protected backLabel() {
    const traveller = this.traveller();
    const name = traveller ? this.hatchery.name(traveller.dragon) : '';
    return tripText(this.i.locale(), 'backLabel', { name });
  }
  protected depart(id: string) {
    const dragon = dragonById(id);
    this.happen('depart', id);
    this.sounds.play('fly');
    this.notice.set(
      tripText(this.i.locale(), 'left', { name: dragon ? this.hatchery.name(dragon) : '' }),
    );
  }
  protected arrived(id: string) {
    this.happen('pet', id);
    this.sounds.play('meet');
  }
  protected shake() {
    this.happen('pet', 'globe');
    this.sounds.play('snow');
  }

  protected pet(id: string, name: string) {
    this.happen('pet', id);
    this.sounds.play('pet', name.length);
    this.notice.set(this.t('hello', { name }));
  }

  /** A tap on the picture itself: whoever is nearest says hello. The album does the same. */
  protected tapScene(event: MouseEvent, box: HTMLElement) {
    if (event.target instanceof Element && event.target.closest('button')) return;
    const { left, top, width, height } = box.getBoundingClientRect();
    const x = (event.clientX - left) / width;
    const y = (event.clientY - top) / height;
    // Figures stand on their spot, so their middle is a little above it.
    const away = (spot: Spot) => {
      const at = project([spot[0], 0.45, spot[2]]);
      return Math.hypot((at.x - x) * VALLEY_ASPECT, at.y - y);
    };
    const near = [
      ...this.friends().map((id) => ({
        id: id as string,
        name: this.friendName(id),
        away: away(this.home(id)),
      })),
      ...this.dragons().map(({ dragon }, index) => ({
        id: dragon.id,
        name: this.hatchery.name(dragon),
        away: away(DRAGON_HOMES[index]!),
      })),
    ].sort((a, b) => a.away - b.away)[0];
    if (this.trips.globe() && away(GLOBE_SPOT) < REACH && away(GLOBE_SPOT) < (near?.away ?? 1))
      this.shake();
    else if (near && near.away < REACH) this.pet(near.id, near.name);
  }

  private home(friend: FriendId): Spot {
    const index = landOf(this.land()).creatures.findIndex(({ id }) => id === creatureOf(friend));
    const home = HOMES[index]!;
    return isGolden(friend) ? goldenHome(home) : home;
  }

  private happen(kind: ValleyEvent['kind'], target: ValleyEvent['target']) {
    this.event.update((last) => ({ n: (last?.n ?? 0) + 1, kind, target }));
  }

  /** The button that was tapped is gone, so the panel's title takes the focus. */
  private focusHeading() {
    setTimeout(() => untracked(this.heading)?.nativeElement.focus({ preventScroll: true }), 0);
  }
}
