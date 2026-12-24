import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { Theatre } from './theatre';

/** The theatre's small loading scene: a puppet peeping out between the curtains. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./theatre-loader-world').then((m) => m.TheatreLoaderWorld);

/**
 * A level of The Story Theatre.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-theatre-route',
  imports: [Theatre, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-theatre animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="theatre" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="theatre" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'theatre' },
})
export class TheatreRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./theatre');
  protected readonly loaderScene = loaderScene;
}
