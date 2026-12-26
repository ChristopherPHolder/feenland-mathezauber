import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { VoltHouse } from './volt';

/** The small loading scene: a spark runs round a circle of cable, and three bulbs light up. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./volt-loader-world').then((m) => m.VoltLoaderWorld);

/**
 * A level of The Dark Doll's House.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-volt-route',
  imports: [VoltHouse, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-volt animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="volt" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="volt" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'volt' },
})
export class VoltRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./volt');
  protected readonly loaderScene = loaderScene;
}
