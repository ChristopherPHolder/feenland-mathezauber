import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import type { WorldLoader } from '../../shared/three/three-stage';
import { Suitcase } from './suitcase';

/** The packing room's small loading scene: things hopping into a bouncing suitcase. */
const loaderScene: WorldLoader<null> = () =>
  import('./suitcase-loader-world').then((m) => m.SuitcaseLoaderWorld);

/**
 * A level of Pack My Suitcase.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-suitcase-route',
  imports: [Suitcase, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-suitcase animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="suitcase" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="suitcase" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'suitcase' },
})
export class SuitcaseRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./suitcase');
  protected readonly loaderScene = loaderScene;
}
