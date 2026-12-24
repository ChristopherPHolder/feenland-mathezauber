import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { Glass } from './glass';

/** The workshop's small loading scene: a stained-glass window lights up pane by pane. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./glass-loader-world').then((m) => m.GlassLoaderWorld);

/**
 * A Glass Workshop level.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-glass-route',
  imports: [Glass, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-glass animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="glass" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="glass" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'glass' },
})
export class GlassRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./glass');
  protected readonly loaderScene = loaderScene;
}
