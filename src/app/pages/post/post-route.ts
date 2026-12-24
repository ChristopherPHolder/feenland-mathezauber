import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { Post } from './post';

/** The post's small loading scene: the dragon circles its mailbox. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./post-loader-world').then((m) => m.PostLoaderWorld);

/**
 * A level of The Dragon Post.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-post-route',
  imports: [Post, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-post animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="post" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="post" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'post' },
})
export class PostRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./post');
  protected readonly loaderScene = loaderScene;
}
