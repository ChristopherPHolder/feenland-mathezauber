import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { SleepyRobots } from './robots';

/** The small loading scene: three robots go round the Sun, and Zip races past. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./robots-loader-world').then((m) => m.RobotsLoaderWorld);

/**
 * A level of The Sleepy Robots.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-robots-route',
  imports: [SleepyRobots, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-robots animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="robots" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="robots" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'robots' },
})
export class RobotsRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./robots');
  protected readonly loaderScene = loaderScene;
}
