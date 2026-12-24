import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { Fair } from './fair';

/** Rosa's stall in small: she draws ball after ball from her glass bag. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./fair-loader-world').then((m) => m.FairLoaderWorld);

/**
 * A level of The Wishing Fair.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-fair-route',
  imports: [Fair, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-fair animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="fair" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="fair" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'fair' },
})
export class FairRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./fair');
  protected readonly loaderScene = loaderScene;
}
