import { DOCUMENT } from '@angular/common';
import { computed, inject, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { supportsWebGL } from '../../shared/three/three-stage';

export type GamesView = 'map' | 'list';

/**
 * How this device shows the games: the 3D map, or the plain list for anyone who prefers it.
 * Without WebGL there is no map to choose.
 */
@Service()
export class GamesViewChoice {
  private readonly picked = saved<GamesView>('feenland.device.games-view', (stored) =>
    stored === 'list' ? 'list' : 'map',
  );
  readonly mapAvailable = supportsWebGL(inject(DOCUMENT));
  readonly view = computed<GamesView>(() => (this.mapAvailable ? this.picked() : 'list'));

  show(view: GamesView) {
    this.picked.set(view);
  }
}
