import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { DeepDive } from './dive';

/** The small loading scene: the submarine putters round a buoy's rope. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./dive-loader-world').then((m) => m.DiveLoaderWorld);

/**
 * A level of The Deep Dive.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-dive-route',
  imports: [DeepDive, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-dive animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="dive" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="dive" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'dive' },
})
export class DiveRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./dive');
  protected readonly loaderScene = loaderScene;
}
