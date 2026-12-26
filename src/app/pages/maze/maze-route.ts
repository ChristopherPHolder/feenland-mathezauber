import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { WanderingLibrary } from './maze';

/** The small loading scene: a row of shelves slides, and the mole walks through. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./maze-loader-world').then((m) => m.MazeLoaderWorld);

/**
 * A level of The Wandering Library.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-maze-route',
  imports: [WanderingLibrary, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-maze animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="maze" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="maze" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'maze' },
})
export class MazeRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./maze');
  protected readonly loaderScene = loaderScene;
}
