import { computed, Service } from '@angular/core';
import { saved } from '../saved';
import {
  isBack,
  offers,
  openCard,
  parseTrips,
  Postcard,
  send,
  showInGlobe,
  travel,
  tripLength,
} from './trips';

/** The child's dragon trips: who is on the way, the postcards and what the snow globe shows. */
@Service()
export class TripStore {
  private readonly state = saved('feenland.trips.v1', parseTrips);
  readonly trips = computed(() => this.state());
  readonly out = computed(() => this.state().out);
  /** The dragon is home again, and its postcard waits to be opened. */
  readonly back = computed(() => isBack(this.state()));
  readonly cards = computed(() => this.state().cards);
  readonly globe = computed(() => this.state().globe);
  readonly length = computed(() => tripLength(this.state()));

  offers(places: readonly string[]): readonly string[] {
    return offers(this.state(), places);
  }
  send(dragon: string, place: string) {
    this.state.update((trips) => send(trips, dragon, place));
  }
  /** New level stars; a replay brings none. */
  travel(stars: number) {
    if (stars > 0) this.state.update((trips) => travel(trips, stars));
  }
  /** The card that was opened, or null when nobody is back. */
  open(): Postcard | null {
    if (!this.back()) return null;
    this.state.update(openCard);
    return this.cards()[0] ?? null;
  }
  showInGlobe(place: string) {
    this.state.update((trips) => showInGlobe(trips, place));
  }
}
