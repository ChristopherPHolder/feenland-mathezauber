import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { PickyMonsters } from './picky';

/** The small loading scene: a monster gulps down one thing after the other. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./picky-loader-world').then((m) => m.PickyLoaderWorld);

/**
 * A level of The Picky Monsters.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-picky-route',
  imports: [PickyMonsters, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-picky animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="picky" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="picky" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'picky' },
})
export class PickyRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./picky');
  protected readonly loaderScene = loaderScene;
}
