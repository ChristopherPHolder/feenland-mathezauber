import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { GrowingFarm } from './farm';

/** The small loading scene: a hen lays one egg after the other. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./farm-loader-world').then((m) => m.FarmLoaderWorld);

/**
 * A level of The Growing Farm.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-farm-route',
  imports: [GrowingFarm, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-farm animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="farm" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="farm" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'farm' },
})
export class FarmRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./farm');
  protected readonly loaderScene = loaderScene;
}
