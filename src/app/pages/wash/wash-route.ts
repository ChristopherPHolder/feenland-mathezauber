import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { WashingDay } from './wash';

/** The small loading scene: Wilma carries a sock along her line. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./wash-loader-world').then((m) => m.WashLoaderWorld);

/**
 * A level of Washing Day.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-wash-route',
  imports: [WashingDay, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-wash animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="wash" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="wash" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'wash' },
})
export class WashRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./wash');
  protected readonly loaderScene = loaderScene;
}
