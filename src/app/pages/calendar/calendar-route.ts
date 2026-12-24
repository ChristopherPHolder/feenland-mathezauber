import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { Calendar } from './calendar';

/** The house's small loading scene: Tilo tears leaf after leaf off a calendar. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./calendar-loader-world').then((m) => m.CalendarLoaderWorld);

/**
 * A level of The Calendar House.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-calendar-route',
  imports: [Calendar, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-calendar animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="calendar" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="calendar" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'calendar' },
})
export class CalendarRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./calendar');
  protected readonly loaderScene = loaderScene;
}
