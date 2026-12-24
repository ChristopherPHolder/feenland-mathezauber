import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { Pasture } from './pasture';

/** A meadow in small: tile after tile comes down, the fence goes up, and a dragon hops in. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./pasture-loader-world').then((m) => m.PastureLoaderWorld);

/**
 * A level of Dragon Meadows.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-pasture-route',
  imports: [Pasture, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-pasture animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="pasture" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="pasture" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'pasture' },
})
export class PastureRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./pasture');
  protected readonly loaderScene = loaderScene;
}
