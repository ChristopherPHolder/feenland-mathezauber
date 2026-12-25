import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { ValleyPage } from './valley';

/** The Dragon Valley. The shell shows on the tap; the page's own code downloads inside `@defer`. */
@Component({
  selector: 'app-valley-route',
  imports: [ValleyPage, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-valley animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="valley" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="valley" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'valley' },
})
export class ValleyRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./valley');
}
