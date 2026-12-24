import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { Garden } from './garden';
/** The garden's small loading scene: Momo hops along a row of glowing stones. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./garden-loader-world').then((m) => m.GardenLoaderWorld);

/**
 * A Hundred Garden level.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-garden-route',
  imports: [Garden, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-garden animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="garden" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="garden" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'garden' },
})
export class GardenRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./garden');
  protected readonly loaderScene = loaderScene;
}
