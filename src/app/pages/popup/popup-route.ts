import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { PopupBook } from './popup';

/** The small loading scene: a page of the book opens, and its landscape jumps up. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./popup-loader-world').then((m) => m.PopupLoaderWorld);

/**
 * A level of The Pop-up Book.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-popup-route',
  imports: [PopupBook, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-popup animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="popup" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="popup" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'popup' },
})
export class PopupRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./popup');
  protected readonly loaderScene = loaderScene;
}
