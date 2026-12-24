import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { UsageDashboard } from './usage-dashboard';

/**
 * `/admin/usage`, the owner's private usage dashboard (issue #591). Only the owner's
 * `/account` page links here. The dashboard's code downloads in `@defer`, so no visitor's first download carries it, and the
 * Worker decides who may see any numbers.
 */
@Component({
  selector: 'app-usage-route',
  imports: [UsageDashboard, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-usage-dashboard animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone' },
})
export class UsageRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./usage-dashboard');
}
