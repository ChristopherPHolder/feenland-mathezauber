import { Component, inject, viewChild } from '@angular/core';
import { Loader } from '@feenland/ui';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import type { AdminGroupRef, AdminGrownUp } from '../../core/accounts/admin-people';
import { loadable } from '../../shared/loadable';
import { AdminAsk } from './admin-ask';
import { PeopleApi, peopleError } from './people-api';
import { PeopleSearch } from './people-search';
import { day, names } from './people-text';
import { PersonGroups } from './person-groups';

/** One grown-up's account: their groups, and deleting it. */
@Component({
  selector: 'app-grown-up-detail',
  imports: [AdminAsk, PersonGroups, RouterLink, Loader],
  template: `<p><a routerLink="/admin/people">All people</a></p>
    @if (user.value(); as u) {
      <h1>{{ u.name }}</h1>
      <p class="sub">Grown-up · {{ u.email }} · joined {{ day(u.createdAt) }}</p>
    }
    <app-admin-ask #ask />
    @if (user.error(); as error) {
      <p role="alert">{{ failure(error) }}</p>
    }
    @if (user.value(); as u) {
      <app-person-groups
        [name]="u.name"
        [groups]="u.groups"
        [busy]="ask.busy()"
        addHint="They become a co-owner: they see every child in it and can change it."
        (takeOut)="takeOut(u, $event)"
        (add)="add(u, $event)"
      />
      <section class="card" aria-labelledby="delete-title">
        <h2 id="delete-title">Delete this account</h2>
        @if (u.admin) {
          <p class="hint">
            This is an admin's account. It can only be deleted by its owner, on the grown-up pages.
          </p>
        } @else {
          <p class="hint">
            Groups they run alone go with it, with the children who are in no other group. Groups
            with a co-owner pass to them.
          </p>
          <button type="button" class="danger" [disabled]="ask.busy()" (click)="remove(u)">
            Delete {{ u.name }}'s account
          </button>
        }
      </section>
    } @else if (user.isLoading()) {
      <p class="loading" role="status"><ui-loader />Loading…</p>
    }`,
  styleUrl: './people.css',
})
export class GrownUpDetail {
  private readonly api = inject(PeopleApi);
  private readonly search = inject(PeopleSearch);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  private readonly ask = viewChild.required(AdminAsk);
  protected readonly failure = peopleError;
  protected readonly day = day;

  protected readonly user = loadable({
    params: () => this.params().get('id') ?? undefined,
    loader: ({ params }) => this.api.grownUp(params),
  });

  protected takeOut(user: AdminGrownUp, group: AdminGroupRef) {
    this.ask().ask({
      heading: `Take ${user.name} out of ${group.name}?`,
      text: `${user.name} keeps their account but no longer sees these children. Open invites and the classroom devices they set up stop working. A device where a child is already signed in stays signed in.`,
      confirm: 'Take out',
      run: () => this.changed(this.api.takeOut(group.id, 'grown-ups', user.id)),
      done: `${user.name} is no longer in ${group.name}.`,
    });
  }

  protected add(user: AdminGrownUp, group: AdminGroupRef) {
    this.ask().ask({
      heading: `Put ${user.name} in ${group.name}?`,
      text: `${user.name} (${user.email}) will see every child in it, with their progress, and can change it.`,
      confirm: 'Put in',
      run: () => this.changed(this.api.addToGroup(group.id, 'grown-ups', user.id)),
      done: `${user.name} is now a co-owner of ${group.name}.`,
    });
  }

  protected remove(user: AdminGrownUp) {
    const lost = user.groups.filter((group) => group.alone).map((group) => group.name);
    this.ask().ask({
      heading: `Delete ${user.name}'s account?`,
      text: lost.length
        ? `This also deletes ${names(lost)}, with every child who is in no other group and all their progress.`
        : 'No family or class is deleted with it.',
      check: 'I understand that this can’t be undone',
      confirm: 'Delete for good',
      run: async () => {
        await this.api.remove('grown-ups', user.id);
        this.search.notice.set(`${user.name}'s account was deleted.`);
        await this.router.navigateByUrl('/admin/people');
      },
    });
  }

  private async changed(request: Promise<unknown>) {
    try {
      await request;
    } finally {
      this.user.reload();
    }
  }
}
