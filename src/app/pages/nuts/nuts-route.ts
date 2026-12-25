import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { NutMachine } from './nuts';

/** The small loading scene: a nut rolls over a switch, and the switch tips. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./nuts-loader-world').then((m) => m.NutsLoaderWorld);

/**
 * A level of The Nut Machine.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-nuts-route',
  imports: [NutMachine, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-nuts animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="nuts" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="nuts" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'nuts' },
})
export class NutsRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./nuts');
  protected readonly loaderScene = loaderScene;
}
