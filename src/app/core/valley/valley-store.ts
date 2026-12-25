import { computed, Service, signal } from '@angular/core';
import { saved } from '../saved';
import { LandId, LANDS, ThingId } from './lands';
import {
  earnSeeds,
  friendsIn,
  FriendId,
  movePlant,
  parseValley,
  plant,
  putAway,
  startValley,
  welcome,
  wishes,
} from './valley';

/** The child's Dragon Valley: star seeds, what grows where, and who lives there. */
@Service()
export class ValleyStore {
  private readonly state = saved('feenland.valley.v1', parseValley);
  readonly valley = computed(() => this.state());
  readonly saveFailed = this.state.saveFailed;
  readonly seeds = computed(() => this.state().seeds);
  /** Seeds the last finished level brought; a replay brings none. */
  readonly won = signal(0);
  /** Friends who live here, and how many there are to find in all. */
  readonly friends = computed(() => this.state().friends);
  readonly totalFriends = LANDS.reduce((sum, land) => sum + land.creatures.length * 2, 0);
  /** Friends standing at the edge of the valley, waiting to be found. */
  readonly waiting = computed(() =>
    LANDS.flatMap((land) => wishes(this.state(), land.id).filter((wish) => wish.waiting)),
  );

  /** The first visit brings the gift; later ones change nothing. */
  open(stars: number) {
    if (!this.state().started) this.state.update((valley) => startValley(valley, stars));
  }

  /** New level stars; `earlier` is how many the child had before them. */
  earn(stars: number, earlier: number) {
    this.won.set(stars);
    if (!stars) return;
    this.state.update((valley) => earnSeeds(valley, stars, earlier));
  }

  /** False when nothing changed: the patch is taken, or the seeds do not reach. */
  plant(land: LandId, patch: number, thing: ThingId): boolean {
    return this.change((valley) => plant(valley, land, patch, thing));
  }

  putAway(land: LandId, patch: number): boolean {
    return this.change((valley) => putAway(valley, land, patch));
  }

  move(land: LandId, from: number, to: number): boolean {
    return this.change((valley) => movePlant(valley, land, from, to));
  }

  welcome(land: LandId, friend: FriendId): boolean {
    return this.change((valley) => welcome(valley, land, friend));
  }

  friendsIn(land: LandId): FriendId[] {
    return friendsIn(this.state(), land);
  }

  private change(step: (valley: ReturnType<typeof this.valley>) => ReturnType<typeof this.valley>) {
    const before = this.state();
    const after = step(before);
    if (after === before) return false;
    this.state.set(after);
    return true;
  }
}
