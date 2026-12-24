import type { Routes } from '@angular/router';
import { AccountRoute } from './account-route';

/**
 * The grown-up pages (issue #514). Each shows the same small shell, which loads the pages'
 * code in `@defer`; `data.account` names the page. The player guard lets them open with nobody
 * playing on the device.
 */
export const accountRoutes: Routes = [
  { path: 'account', component: AccountRoute, data: { account: 'home' } },
  { path: 'account/sign-in', component: AccountRoute, data: { account: 'sign-in' } },
  { path: 'account/sign-up', component: AccountRoute, data: { account: 'sign-up' } },
  { path: 'account/new', component: AccountRoute, data: { account: 'new-group' } },
  { path: 'account/keep', component: AccountRoute, data: { account: 'keep' } },
  { path: 'account/progress', component: AccountRoute, data: { account: 'progress' } },
  { path: 'account/invite/:code', component: AccountRoute, data: { account: 'invite' } },
  { path: 'account/groups/:group', component: AccountRoute, data: { account: 'group' } },
  { path: 'account/groups/:group/add', component: AccountRoute, data: { account: 'add-kids' } },
  { path: 'account/groups/:group/cards', component: AccountRoute, data: { account: 'cards' } },
  {
    path: 'account/groups/:group/overview',
    component: AccountRoute,
    data: { account: 'overview' },
  },
  {
    path: 'account/groups/:group/practice',
    component: AccountRoute,
    data: { account: 'practice' },
  },
  { path: 'account/groups/:group/kids/:kid', component: AccountRoute, data: { account: 'kid' } },
];
