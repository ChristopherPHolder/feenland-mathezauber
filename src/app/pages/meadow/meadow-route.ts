import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { Meadow } from './meadow';
/** The meadow's small loading scene: a frog hops past a signboard whose flower bars grow. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./meadow-loader-world').then((m) => m.MeadowLoaderWorld);

/**
 * A meadow count level.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-meadow-route',
  imports: [Meadow, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-meadow animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="meadow" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="meadow" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'meadow' },
})
export class MeadowRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./meadow');
  protected readonly loaderScene = loaderScene;
}
