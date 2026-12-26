import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { GhostHotel } from './hotel';

/** The small loading scene: a little ghost that floats round a brass bell. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./hotel-loader-world').then((m) => m.HotelLoaderWorld);

/**
 * A level of The Ghost Hotel.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-hotel-route',
  imports: [GhostHotel, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-hotel animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="hotel" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="hotel" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'hotel' },
})
export class HotelRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./hotel');
  protected readonly loaderScene = loaderScene;
}
