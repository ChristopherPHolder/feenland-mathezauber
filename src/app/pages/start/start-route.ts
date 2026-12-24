import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { ClassDevice } from './class-device';
import { KidLogin } from './kid-login';
import { MyPlayer } from './my-player';
import { NewPlayer } from './new-player';
import { Start } from './start';

/**
 * The start screens (issue #514): who plays, making a player, changing one, a child's login
 * and a classroom device. Each route
 * commits on the tap and shows its shell at once; the page's code downloads inside `@defer`.
 */
@Component({
  selector: 'app-start-route',
  imports: [Start, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-start animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone' },
})
export class StartRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./start');
}

@Component({
  selector: 'app-new-player-route',
  imports: [NewPlayer, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-new-player animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone' },
})
export class NewPlayerRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./new-player');
}

@Component({
  selector: 'app-my-player-route',
  imports: [MyPlayer, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-my-player animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone' },
})
export class MyPlayerRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./my-player');
}

@Component({
  selector: 'app-kid-login-route',
  imports: [KidLogin, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-kid-login animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone' },
})
export class KidLoginRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./kid-login');
}

@Component({
  selector: 'app-class-device-route',
  imports: [ClassDevice, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-class-device animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone' },
})
export class ClassDeviceRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./class-device');
}
