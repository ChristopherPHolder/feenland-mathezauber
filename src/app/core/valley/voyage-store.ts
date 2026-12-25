import { computed, Service } from '@angular/core';
import { saved } from '../saved';
import type { LandId } from './lands';
import {
  build,
  goTo,
  isShipReady,
  nextLand,
  openLands,
  parseVoyage,
  sail,
  shipPieces,
} from './voyage';

/** The child's ship, the lands that are open and the one it is in. */
@Service()
export class VoyageStore {
  private readonly state = saved('feenland.voyage.v1', parseVoyage);
  readonly here = computed(() => this.state().here);
  readonly lands = computed(() => openLands(this.state()));
  /** The land the ship is for; null when every land is open. */
  readonly next = computed(() => nextLand(this.state()));
  readonly needed = computed(() => shipPieces(this.state()));
  readonly pieces = computed(() => Math.min(this.state().pieces, this.needed()));
  readonly ready = computed(() => isShipReady(this.state()));

  /** New level stars; a replay brings none. */
  build(stars: number) {
    if (stars > 0) this.state.update((voyage) => build(voyage, stars));
  }
  sail() {
    this.state.update(sail);
  }
  goTo(land: LandId) {
    if (land !== this.here()) this.state.update((voyage) => goTo(voyage, land));
  }
}
