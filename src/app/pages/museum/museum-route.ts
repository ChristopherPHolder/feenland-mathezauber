import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { TimeMuseum } from './museum';

/** The small loading scene: a clock whose hands run backwards, with the sun and the moon going round it. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./museum-loader-world').then((m) => m.MuseumLoaderWorld);

/**
 * A level of The Time Museum.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-museum-route',
  imports: [TimeMuseum, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-museum animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="museum" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="museum" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'museum' },
})
export class MuseumRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./museum');
  protected readonly loaderScene = loaderScene;
}
