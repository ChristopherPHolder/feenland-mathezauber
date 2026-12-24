import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { Games } from './games';
import { GamesViewChoice } from './games-view-choice';
import { GamesMap } from './map/games-map';
/**
 * The games hub: the 3D map of games, or the list for anyone who picked it (and for the school
 * book, which is one long list of lessons).
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-games-route',
  imports: [Games, GamesMap, RouteBlank, RouteLoader],
  template: `@if (map()) {
      @defer (on immediate) {
        <app-games-map />
      } @placeholder {
        <app-route-blank />
      } @loading (after 120ms; minimum 400ms) {
        <app-route-loader animate.leave="is-route-leave" />
      }
    } @else {
      @defer (on immediate) {
        <app-games animate.enter="is-route-enter" />
      } @placeholder {
        <app-route-blank />
      } @loading (after 120ms; minimum 400ms) {
        <app-route-loader animate.leave="is-route-leave" />
      }
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone' },
})
export class GamesRoute {
  /** Fetches the page ahead of the tap (core/page-preload): the map, which most children see. */
  static readonly load = () => import('./map/games-map');
  private readonly choice = inject(GamesViewChoice);
  private readonly book = inject(ActivatedRoute).snapshot.data['shelf'] === 'book';
  protected readonly map = computed(() => !this.book && this.choice.view() === 'map');
}
