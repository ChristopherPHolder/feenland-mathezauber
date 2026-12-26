import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { WetPaint } from './paint';

/** The small loading scene: the road roller paints a rainbow round in a circle. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./paint-loader-world').then((m) => m.PaintLoaderWorld);

/**
 * A level of Wet Paint!.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-paint-route',
  imports: [WetPaint, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-paint animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="paint" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="paint" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'paint' },
})
export class PaintRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./paint');
  protected readonly loaderScene = loaderScene;
}
