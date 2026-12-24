import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { Today } from './today';
/**
 * Today's adventure.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-today-route',
  imports: [Today, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-today />
    } @placeholder {
      <app-route-blank />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone' },
})
export class TodayRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./today');
}
