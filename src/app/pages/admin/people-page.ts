import { Component, computed, DestroyRef, DOCUMENT, inject } from '@angular/core';
import { Loader } from '@feenland/ui';
import { toSignal } from '@angular/core/rxjs-interop';
import { Meta } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AccountsError } from '../../core/accounts/accounts-http';
import { GrownUpApi } from '../../core/accounts/grown-up-api';
import { GrownUps } from '../../core/accounts/grown-ups';
import { loadable } from '../../shared/loadable';
import { AdminBar } from './admin-bar';
import { GroupDetail } from './group-detail';
import { GrownUpDetail } from './grown-up-detail';
import { KidDetail } from './kid-detail';
import { PeopleList } from './people-list';

/** The frame around the people admin's pages: only the owner gets past it. */
@Component({
  selector: 'app-people-page',
  imports: [AdminBar, GroupDetail, GrownUpDetail, KidDetail, PeopleList, RouterLink, Loader],
  template: `<div class="people" lang="en">
    <app-admin-bar />
    @switch (view()) {
      @case ('checking') {
        <p class="card note loading" role="status"><ui-loader />Loading…</p>
      }
      @case ('signed-out') {
        <section class="card note" aria-labelledby="sign-in-title">
          <h2 id="sign-in-title">Sign in first</h2>
          <p>This page is only for the owner's grown-up account.</p>
          <a
            class="button primary"
            routerLink="/account/sign-in"
            [queryParams]="{ next: '/admin/people' }"
            >Sign in</a
          >
        </section>
      }
      @case ('hidden') {
        <section class="card note" aria-labelledby="hidden-title">
          <h2 id="hidden-title">This page isn't available</h2>
          <p>There is nothing here for this account.</p>
          <a class="button secondary" routerLink="/">Back to the adventure</a>
        </section>
      }
      @case ('failed') {
        <section class="card note" aria-labelledby="failed-title">
          <h2 id="failed-title">The page didn't load</h2>
          <p>The server didn't answer, or this device is offline.</p>
          <button type="button" class="button primary" (click)="access.reload()">Try again</button>
        </section>
      }
      @case ('list') {
        <app-people-list />
      }
      @case ('group') {
        <app-group-detail />
      }
      @case ('grown-up') {
        <app-grown-up-detail />
      }
      @case ('kid') {
        <app-kid-detail />
      }
    }
  </div>`,
  styleUrl: './people.css',
  styles: `
    .people {
      max-width: 1080px;
      margin: 0 auto;
      padding: var(--space-small) 20px var(--space-section);
      color: var(--ink);
    }
    @media (max-width: 600px) {
      .people {
        padding-inline: var(--page-gutter);
      }
    }
  `,
})
export class PeoplePage {
  private readonly grownUps = inject(GrownUps);
  private readonly api = inject(GrownUpApi);
  private readonly data = toSignal(inject(ActivatedRoute).data, { initialValue: {} });
  protected readonly access = loadable({
    params: () => this.grownUps.user()?.id,
    loader: () => this.api.isAdmin(),
  });

  protected readonly view = computed(() => {
    const status = this.grownUps.status();
    if (status === 'unknown') return 'checking';
    if (status === 'signed-out') return 'signed-out';
    if (this.access.value()) return (this.data() as { people?: string }).people ?? 'list';
    const error = this.access.error();
    if (error) return error instanceof AccountsError && error.status === 404 ? 'hidden' : 'failed';
    return this.access.value() === undefined ? 'checking' : 'hidden';
  });

  constructor() {
    const document = inject(DOCUMENT);
    const meta = inject(Meta);
    const title = document.title;
    meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });
    document.title = 'People · Scoluna';
    void this.grownUps.ready();
    inject(DestroyRef).onDestroy(() => {
      meta.removeTag('name="robots"');
      document.title = title;
    });
  }
}
