import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { WildPlace } from './wild';

/** The small loading scene: a tree, and one after the other comes to live there. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./wild-loader-world').then((m) => m.WildLoaderWorld);

/**
 * A level of The Little Wilderness.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-wild-route',
  imports: [WildPlace, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-wild animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="wild" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="wild" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'wild' },
})
export class WildRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./wild');
  protected readonly loaderScene = loaderScene;
}
