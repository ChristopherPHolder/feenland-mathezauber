import { Component } from '@angular/core';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { MyPlayer } from './my-player';
import { NewPlayer } from './new-player';
import { Start } from './start';

/**
 * The start screens (issue #514): who plays, making a player and changing one. Each route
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
export class StartRoute {}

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
export class NewPlayerRoute {}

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
export class MyPlayerRoute {}
