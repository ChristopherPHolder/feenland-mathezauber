import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { SnowDogs } from './snow';

/** The small loading scene: a dog digs something out of the snow. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./snow-loader-world').then((m) => m.SnowLoaderWorld);

/**
 * A level of Snow Dogs.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-snow-route',
  imports: [SnowDogs, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-snow animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="snow" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="snow" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'snow' },
})
export class SnowRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./snow');
  protected readonly loaderScene = loaderScene;
}
