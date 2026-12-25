import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { FlyingCarpets } from './carpet';

/** The small loading scene: Nella flies round on her carpet, over the clouds. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./carpet-loader-world').then((m) => m.CarpetLoaderWorld);

/**
 * A level of The Flying Carpets.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-carpet-route',
  imports: [FlyingCarpets, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-carpet animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="carpet" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="carpet" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'carpet' },
})
export class CarpetRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./carpet');
  protected readonly loaderScene = loaderScene;
}
