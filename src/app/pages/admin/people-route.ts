import { Component } from '@angular/core';
import type { Routes } from '@angular/router';
import { RouteBlank } from '../../shared/loading/route-blank';
import { RouteLoader } from '../../shared/loading/route-loader';
import { routeShellStyles } from '../../shared/loading/route-shell';
import { PeoplePage } from './people-page';

/**
 * `/admin/people`: the owner looks after accounts, families and classrooms. Like the usage
 * dashboard its code downloads in `@defer`, and the Worker decides who may see or change anything.
 */
@Component({
  selector: 'app-people-route',
  imports: [PeoplePage, RouteBlank, RouteLoader],
  template: `@defer (on immediate) {
      <app-people-page animate.enter="is-route-enter" />
    } @placeholder {
      <app-route-blank />
    } @loading (after 120ms; minimum 400ms) {
      <app-route-loader animate.leave="is-route-leave" />
    }`,
  styles: routeShellStyles,
  host: { class: 'is-route-tone' },
})
export class PeopleRoute {
  /** Fetches the page ahead of the tap (core/page-preload). */
  static readonly load = () => import('./people-page');
}

/** `data.people` names the page. */
export const peopleRoutes: Routes = [
  { path: 'admin/people', component: PeopleRoute, data: { people: 'list' } },
  { path: 'admin/people/groups/:id', component: PeopleRoute, data: { people: 'group' } },
  { path: 'admin/people/grown-ups/:id', component: PeopleRoute, data: { people: 'grown-up' } },
  { path: 'admin/people/kids/:id', component: PeopleRoute, data: { people: 'kid' } },
];
