import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { AroundTheWorld } from './globe';

/** The small loading scene: the balloon goes round a turning globe. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./globe-loader-world').then((m) => m.GlobeLoaderWorld);

/**
 * A level of Around the World.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-globe-route',
  imports: [AroundTheWorld, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-globe animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="globe" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="globe" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'globe' },
})
export class GlobeRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./globe');
  protected readonly loaderScene = loaderScene;
}
