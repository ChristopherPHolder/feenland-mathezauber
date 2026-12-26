import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { AgentChameleon } from './agent';

/** The small loading scene: the chameleon sits on its machine and changes its colour. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./agent-loader-world').then((m) => m.AgentLoaderWorld);

/**
 * A level of Agent Chameleon.
 * The route commits on the tap and shows this shell at once; the page's own code downloads
 * inside the `@defer` block, so it stays out of the first bundle.
 */
@Component({
  selector: 'app-agent-route',
  imports: [AgentChameleon, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-agent animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="agent" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="agent" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'agent' },
})
export class AgentRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./agent');
  protected readonly loaderScene = loaderScene;
}
