import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { Bridge } from './bridge';
/** The river's small loading scene: Benno gnawing a log that lies on his ruler. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./bridge-loader-world').then((m) => m.BridgeLoaderWorld);

/**
 * A level of Beaver Bridge.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-bridge-route',
  imports: [Bridge, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-bridge animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="bridge" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="bridge" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'bridge' },
})
export class BridgeRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./bridge');
  protected readonly loaderScene = loaderScene;
}
