import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { SunbeamPalace } from './ray';

/** The small loading scene: a sunbeam goes from mirror to mirror and wakes a frog. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./ray-loader-world').then((m) => m.RayLoaderWorld);

/**
 * A level of The Sunbeam Palace.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-ray-route',
  imports: [SunbeamPalace, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-ray animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="ray" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="ray" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'ray' },
})
export class RayRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./ray');
  protected readonly loaderScene = loaderScene;
}
