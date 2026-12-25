import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { RunawayPlanets } from './planets';

/** The small loading scene: three planets go round the Sun, and Zip races past. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./planets-loader-world').then((m) => m.PlanetsLoaderWorld);

/**
 * A level of The Runaway Planets.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-planets-route',
  imports: [RunawayPlanets, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-planets animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="planets" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="planets" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'planets' },
})
export class PlanetsRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./planets');
  protected readonly loaderScene = loaderScene;
}
