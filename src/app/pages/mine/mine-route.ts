import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { Mine } from './mine';
/** The mine's small loading scene: a cart full of gems rolls along its rails under a lantern. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./mine-loader-world').then((m) => m.MineLoaderWorld);

/**
 * A gem mine level.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-mine-route',
  imports: [Mine, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-mine animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="mine" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="mine" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'mine' },
})
export class MineRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./mine');
  protected readonly loaderScene = loaderScene;
}
