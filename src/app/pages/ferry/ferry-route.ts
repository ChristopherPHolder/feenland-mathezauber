import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { PenguinFerry } from './ferry';

/** The harbour's small loading scene: penguins hop aboard a little ferry, one after the other. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./ferry-loader-world').then((m) => m.FerryLoaderWorld);

/**
 * A level of The Penguin Ferry.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-ferry-route',
  imports: [PenguinFerry, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-ferry animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="ferry" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="ferry" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'ferry' },
})
export class FerryRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./ferry');
  protected readonly loaderScene = loaderScene;
}
