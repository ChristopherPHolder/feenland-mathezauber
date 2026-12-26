import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { BathtubHarbour } from './tub';

/** The small loading scene: a duckling rocks on the waves in a little bathtub. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./tub-loader-world').then((m) => m.TubLoaderWorld);

/**
 * A level of The Bathtub Harbour.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-tub-route',
  imports: [BathtubHarbour, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-tub animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="bathtub" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="bathtub" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'bathtub' },
})
export class TubRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./tub');
  protected readonly loaderScene = loaderScene;
}
