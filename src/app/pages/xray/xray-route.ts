import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { XrayClinic } from './xray';

/** The small loading scene: the light glides over a dog, and there are its bones. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./xray-loader-world').then((m) => m.XrayLoaderWorld);

/**
 * A level of The X-ray Clinic.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-xray-route',
  imports: [XrayClinic, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-xray animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="xray" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="xray" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'xray' },
})
export class XrayRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./xray');
  protected readonly loaderScene = loaderScene;
}
