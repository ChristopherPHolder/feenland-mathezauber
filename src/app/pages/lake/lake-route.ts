import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { LanternLake } from './lake';

/** The lake's small loading scene: three lanterns on their pads, and a firefly between them. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./lake-loader-world').then((m) => m.LakeLoaderWorld);

/**
 * A level of The Lantern Lake.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-lake-route',
  imports: [LanternLake, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-lake animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="lake" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="lake" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'lake' },
})
export class LakeRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./lake');
  protected readonly loaderScene = loaderScene;
}
