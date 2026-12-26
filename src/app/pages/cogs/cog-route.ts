import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { MusicBox } from './cog';

/** The small loading scene: a hamster drives two cogs, and a bear dances on one of them. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./cog-loader-world').then((m) => m.CogLoaderWorld);

/**
 * A level of The Music Box.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-cog-route',
  imports: [MusicBox, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-cog animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="cogs" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="cogs" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'cogs' },
})
export class CogRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./cog');
  protected readonly loaderScene = loaderScene;
}
