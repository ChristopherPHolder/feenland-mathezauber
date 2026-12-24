import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Icon } from '@feenland/ui';

/** The top of every admin page: the way back, the admin pages, and who can see them. */
@Component({
  selector: 'app-admin-bar',
  imports: [Icon, RouterLink, RouterLinkActive],
  template: `<a class="ui-pill" routerLink="/account"
      ><ui-icon kind="back" /><span>Grown-up pages</span></a
    >
    <nav aria-label="Admin">
      <a routerLink="/admin/usage" routerLinkActive="is-on" ariaCurrentWhenActive="page">Usage</a>
      <a routerLink="/admin/people" routerLinkActive="is-on" ariaCurrentWhenActive="page">People</a>
    </nav>
    <p><ui-icon kind="lock" /> Private: only you can see this page</p>`,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-compact);
      margin-bottom: var(--space-large);
    }
    nav {
      display: inline-flex;
      padding: 4px;
      border-radius: var(--radius-button);
      background: var(--paper);
      box-shadow: var(--shadow-rest);
    }
    nav a {
      display: inline-flex;
      align-items: center;
      min-height: 40px;
      padding: 0 18px;
      border-radius: var(--radius-button);
      color: var(--muted);
      font-size: 15px;
      font-weight: 600;
      text-decoration: none;
    }
    nav a:hover {
      color: var(--ink);
    }
    nav a.is-on {
      background: var(--ink);
      color: var(--paper);
    }
    p {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      margin: 0 0 0 auto;
      padding: 8px 14px;
      border-radius: var(--radius-button);
      background: #17255510;
      color: var(--ink);
      font-size: 14px;
      font-weight: 600;
    }
    p ui-icon {
      width: 18px;
      height: 18px;
    }
    @media (max-width: 700px) {
      p {
        margin-left: 0;
      }
    }
  `,
})
export class AdminBar {}
