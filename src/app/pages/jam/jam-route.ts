import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { CaterpillarJam } from './jam';

/** The small loading scene: a caterpillar crawls along a twig. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./jam-loader-world').then((m) => m.JamLoaderWorld);

/**
 * A level of Caterpillar Jam.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-jam-route',
  imports: [CaterpillarJam, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-jam animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="jam" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="jam" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'jam' },
})
export class JamRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./jam');
  protected readonly loaderScene = loaderScene;
}
