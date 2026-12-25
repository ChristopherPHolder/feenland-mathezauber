import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { DragonFace, Icon } from '@feenland/ui';
import { WORLD_CATALOG } from '../../core/catalog';
import { dragonById, DRAGONS } from '../../core/dragons/dragons';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { LocaleService } from '../../core/locale';
import { TripStore } from '../../core/valley/trip-store';
import type { Postcard } from '../../core/valley/trips';
import { DragonPortraits } from '../../shared/dragon-portraits';
import type { PostcardScene } from './postcard-render';
import { Postcards } from './postcards';
import { postcardLine, TripMessageKey, tripText } from './trip-messages';

type View = 'trip' | 'who' | 'album' | { readonly card: Postcard; readonly fresh: boolean };

/**
 * Dragon trips: pick one of three islands and the dragon flies off; every new level star is one
 * leg; then its postcard waits. The album keeps a card of every island, and a tap on one puts
 * the island into the valley's snow globe.
 */
@Component({
  selector: 'app-trip-panel',
  imports: [DragonFace, Icon, RouterLink],
  templateUrl: './trip-panel.html',
  styleUrl: './trip-panel.css',
})
export class TripPanel {
  protected readonly trips = inject(TripStore);
  protected readonly hatchery = inject(HatcheryStore);
  protected readonly portraits = inject(DragonPortraits);
  protected readonly postcards = inject(Postcards);
  protected readonly i = inject(LocaleService);
  /** For the scene: a dragon takes off, a card is opened, or the globe shows another island. */
  readonly sent = output<string>();
  readonly opened = output<string>();
  readonly globe = output<string>();
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');

  /** Every game of the hub is a place to fly to. */
  private readonly places = new Map(
    inject(WORLD_CATALOG)
      .filter((world) => world.id !== 'school')
      .flatMap((world) => world.chapters.map((chapter) => [chapter.id, chapter.title] as const)),
  );
  protected readonly total = this.places.size;
  protected readonly view = signal<View>('trip');
  protected readonly dragons = computed(() => {
    const { hatched } = this.hatchery.hatchery();
    return [...this.hatchery.mixes(), ...DRAGONS.filter(({ id }) => hatched.includes(id))];
  });
  /** Who flies next: the favourite, until the child picks somebody else. */
  protected readonly traveller = linkedSignal(
    () => this.hatchery.favorite() ?? this.dragons()[0] ?? null,
  );
  protected readonly offers = computed(() => this.trips.offers([...this.places.keys()]));
  protected readonly cards = computed(() =>
    this.trips.cards().filter(({ place }) => this.places.has(place)),
  );
  protected readonly legs = computed(() =>
    Array.from({ length: this.trips.out()?.needed ?? 0 }, (_, leg) => leg),
  );
  protected readonly card = computed(() => {
    const view = this.view();
    return typeof view === 'string' ? null : view;
  });

  constructor() {
    this.portraits.load();
    effect(() => {
      const out = this.trips.out();
      const scenes: PostcardScene[] = out
        ? [{ key: out.place, place: out.place, visitor: null }]
        : this.offers().map((place) => ({ key: place, place, visitor: null }));
      if (out && this.trips.back()) scenes.push(this.scene(out));
      if (this.view() === 'album') scenes.push(...this.cards().map((card) => this.scene(card)));
      const open = this.card();
      if (open) scenes.push(this.scene(open.card));
      this.postcards.load(scenes);
    });
  }

  protected t(key: TripMessageKey, values: Record<string, string | number> = {}) {
    return tripText(this.i.locale(), key, values);
  }
  protected n(value: number) {
    return this.i.format(value);
  }
  protected place(id: string) {
    const title = this.places.get(id);
    return title ? this.i.t(title) : '';
  }
  protected dragon(id: string) {
    return dragonById(id);
  }
  protected name(id: string) {
    const dragon = dragonById(id);
    return dragon ? this.hatchery.name(dragon) : '';
  }
  protected picture({ place, dragon }: Postcard) {
    return this.postcards.pictures()[`${place}+${dragon}`] ?? this.postcards.pictures()[place];
  }
  protected line({ place, dragon }: Postcard) {
    return this.t(postcardLine(place, dragon));
  }

  protected fly(place: string) {
    const dragon = this.traveller();
    if (!dragon) return;
    this.trips.send(dragon.id, place);
    this.sent.emit(dragon.id);
    this.focus();
  }

  /** Also called by the page, when the child taps the dragon that has just landed. */
  open() {
    const card = this.trips.open();
    if (!card) return;
    this.view.set({ card, fresh: true });
    this.opened.emit(card.dragon);
    this.focus();
  }

  protected look(card: Postcard) {
    this.trips.showInGlobe(card.place);
    this.view.set({ card, fresh: false });
    this.globe.emit(card.place);
    this.focus();
  }

  protected show(view: View) {
    this.view.set(view);
    this.focus();
  }

  private scene({ place, dragon }: Postcard): PostcardScene {
    const visitor = dragonById(dragon);
    return {
      key: `${place}+${dragon}`,
      place,
      visitor: visitor
        ? {
            dragon: visitor,
            stage: this.hatchery.stage(visitor),
            outfit: this.hatchery.outfit(visitor),
          }
        : null,
    };
  }

  private focus() {
    setTimeout(() => this.heading()?.nativeElement.focus({ preventScroll: true }), 0);
  }
}
