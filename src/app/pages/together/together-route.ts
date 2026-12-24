import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { Together } from './together';
/** The small loading scene: two hatchlings tug a rope to and fro. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./tug-loader-world').then((m) => m.TugLoaderWorld);

/**
 * Play together: a rope pull for two children on one device.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-together-route',
  imports: [Together, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-together animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="together" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="together" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'together' },
})
export class TogetherRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./together');
  protected readonly loaderScene = loaderScene;
}
