import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { ButterflyBall } from './ball';

/** The small loading scene: three butterflies dance in front of the moon. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./ball-loader-world').then((m) => m.BallLoaderWorld);

/**
 * A level of The Butterfly Ball.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-ball-route',
  imports: [ButterflyBall, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-ball animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="ball" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="ball" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'ball' },
})
export class BallRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./ball');
  protected readonly loaderScene = loaderScene;
}
