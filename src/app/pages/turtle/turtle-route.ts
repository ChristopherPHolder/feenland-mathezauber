import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { TurtleLandGame } from './turtle';

/** The small loading scene: Matilda swims, with a tree on her back. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./turtle-loader-world').then((m) => m.TurtleLoaderWorld);

/**
 * A level of Turtle Land.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-turtle-route',
  imports: [TurtleLandGame, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-turtle animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="turtle" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="turtle" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'turtle' },
})
export class TurtleRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./turtle');
  protected readonly loaderScene = loaderScene;
}
