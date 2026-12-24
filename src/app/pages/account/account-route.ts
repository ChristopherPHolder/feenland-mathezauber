import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { AccountPage } from './account-page';

/**
 * The grown-up pages (issue #514) under `/account`. Every route shows this shell at once; the
 * pages' code downloads together inside `@defer`, and the route's `data.account` says which page
 * to show.
 */
@Component({
  selector: 'app-account-route',
  imports: [AccountPage, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-account-page animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone' },
})
export class AccountRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./account-page');
}
