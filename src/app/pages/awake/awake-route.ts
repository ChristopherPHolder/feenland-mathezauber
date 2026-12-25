import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { WhoIsAwake } from './awake';

/** The small loading scene: lights go out one by one, and Flora flies by. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./awake-loader-world').then((m) => m.AwakeLoaderWorld);

/**
 * A level of Who Is Still Awake?.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-awake-route',
  imports: [WhoIsAwake, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-awake animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="awake" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="awake" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'awake' },
})
export class AwakeRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./awake');
  protected readonly loaderScene = loaderScene;
}
