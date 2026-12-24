import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { Weaver } from './weaver';
/** The clearing in small: Tilda threading a ribbon that plays its own pattern. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./weaver-loader-world').then((m) => m.WeaverLoaderWorld);

/**
 * A level of The Pattern Weaver.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-weaver-route',
  imports: [Weaver, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-weaver animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="weaver" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="weaver" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'weaver' },
})
export class WeaverRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./weaver');
  protected readonly loaderScene = loaderScene;
}
