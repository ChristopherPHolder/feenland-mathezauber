import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { Express } from './express';

/** The express's small loading scene: the little train goes round its loop. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./express-loader-world').then((m) => m.ExpressLoaderWorld);

/**
 * A level of The Riddle Express.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-express-route',
  imports: [Express, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-express animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="express" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="express" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'express' },
})
export class ExpressRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./express');
  protected readonly loaderScene = loaderScene;
}
