import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { WorldLoader } from '../../shared/three/three-stage';
import { MarketRoom } from './market-room';

/** The market's small loading scene: a coin flips into the hero's basket. */
const loaderScene: WorldLoader<null> | undefined = () =>
  import('./market-loader-world').then((m) => m.MarketLoaderWorld);

/**
 * The hero's treehouse room. Like the market's levels, the route commits on the tap and shows this
 * shell at once; the room's own code downloads inside the `@defer` block.
 */
@Component({
  selector: 'app-market-room-route',
  imports: [MarketRoom, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-market-room animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank tone="market" />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader tone="market" [scene]="loaderScene" animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone', 'data-tone': 'market' },
})
export class MarketRoomRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./market-room');
  protected readonly loaderScene = loaderScene;
}
