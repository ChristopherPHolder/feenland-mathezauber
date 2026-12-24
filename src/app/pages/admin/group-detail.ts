import { Component, inject, viewChild } from '@angular/core';
import { Loader } from '@feenland/ui';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import type { AdminGroup } from '../../core/accounts/admin-people';
import { loadable } from '../../shared/loadable';
import { AdminAsk } from './admin-ask';
import { PeopleApi, peopleError } from './people-api';
import { PeopleSearch } from './people-search';
import { childCount, day, kindLabel, names, played } from './people-text';

type GrownUp = AdminGroup['grownUps'][number];
type Child = AdminGroup['kids'][number];

/** One family or classroom: who is in it, taking somebody out, and deleting it. */
@Component({
  selector: 'app-group-detail',
  imports: [AdminAsk, RouterLink, Loader],
  template: `<p><a routerLink="/admin/people">All people</a></p>
    @if (group.value(); as g) {
      <h1>{{ g.name }}</h1>
      <p class="sub">
        {{ kind(g.kind) }} · {{ count(g.kids.length) }} · since {{ day(g.createdAt) }}
      </p>
    }
    <app-admin-ask #ask />
    @if (group.error(); as error) {
      <p role="alert">{{ failure(error) }}</p>
    }
    @if (group.value(); as g) {
      <section class="card" aria-labelledby="grown-ups-title">
        <h2 id="grown-ups-title">Grown-ups</h2>
        <p class="hint">
          @if (g.grownUps.length === 1) {
            The only grown-up can't be taken out. Add another one from their own page first, or
            delete the {{ word(g) }}.
          } @else {
            Taking out the owner makes the longest-standing co-owner the owner.
          }
        </p>
        <ul class="rows" role="list">
          @for (user of g.grownUps; track user.id) {
            <li>
              <div class="who">
                <a [routerLink]="['/admin/people/grown-ups', user.id]">{{ user.name }}</a>
                <small>{{ user.email }} · {{ user.role === 'owner' ? 'owner' : 'co-owner' }}</small>
              </div>
              @if (g.grownUps.length > 1) {
                <button
                  type="button"
                  [disabled]="ask.busy()"
                  [attr.aria-label]="'Take out ' + user.name + ' from ' + g.name"
                  (click)="takeGrownUpOut(g, user)"
                >
                  Take out
                </button>
              }
            </li>
          }
        </ul>
      </section>
      <section class="card" aria-labelledby="kids-title">
        <h2 id="kids-title">Children</h2>
        <p class="hint">Taking a child out keeps their profile, stars and login card.</p>
        <ul class="rows" role="list">
          @for (kid of g.kids; track kid.id) {
            <li>
              <div class="who">
                <a [routerLink]="['/admin/people/kids', kid.id]">{{ kid.name }}</a>
                <small>{{ kid.username }} · {{ played(kid.lastPlayedAt) }}</small>
              </div>
              <button
                type="button"
                [disabled]="ask.busy()"
                [attr.aria-label]="'Take out ' + kid.name + ' from ' + g.name"
                (click)="takeKidOut(g, kid)"
              >
                Take out
              </button>
            </li>
          } @empty {
            <li>No children yet.</li>
          }
        </ul>
      </section>
      <section class="card" aria-labelledby="delete-title">
        <h2 id="delete-title">Delete this {{ word(g) }}</h2>
        <p class="hint">
          Children who are in no other group are deleted with it, with all their progress. The
          grown-ups keep their accounts.
        </p>
        <button type="button" class="danger" [disabled]="ask.busy()" (click)="remove(g)">
          Delete {{ g.name }}
        </button>
      </section>
    } @else if (group.isLoading()) {
      <p class="loading" role="status"><ui-loader />Loading…</p>
    }`,
  styleUrl: './people.css',
})
export class GroupDetail {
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
  protected readonly played = played;
  protected readonly kind = kindLabel;
  protected readonly count = childCount;
  protected readonly word = (group: AdminGroup) => kindLabel(group.kind).toLowerCase();

  protected readonly group = loadable({
    params: () => this.params().get('id') ?? undefined,
    loader: ({ params }) => this.api.group(params),
  });

  protected takeKidOut(group: AdminGroup, kid: Child) {
    this.ask().ask({
      heading: `Take ${kid.name} out of ${group.name}?`,
      text: kid.onlyHere
        ? `${kid.name} keeps their stars and login card, but is in no other group, so no grown-up will see them any more. You find them under “In no group”.`
        : `${kid.name} keeps their stars and login card, and stays in their other groups.`,
      confirm: 'Take out',
      run: () => this.changed(this.api.takeOut(group.id, 'kids', kid.id)),
      done: `${kid.name} is no longer in ${group.name}.`,
    });
  }

  protected takeGrownUpOut(group: AdminGroup, user: GrownUp) {
    this.ask().ask({
      heading: `Take ${user.name} out of ${group.name}?`,
      text: `${user.name} keeps their account but no longer sees these children. Open invites and the classroom devices they set up stop working. A device where a child is already signed in stays signed in.`,
      confirm: 'Take out',
      run: () => this.changed(this.api.takeOut(group.id, 'grown-ups', user.id)),
      done: `${user.name} is no longer in ${group.name}.`,
    });
  }

  protected remove(group: AdminGroup) {
    const lost = group.kids.filter((kid) => kid.onlyHere).map((kid) => kid.name);
    this.ask().ask({
      heading: `Delete ${group.name}?`,
      text: lost.length
        ? `This also deletes ${names(lost)}, with all their progress.`
        : 'No child is deleted with it.',
      check: 'I understand that this can’t be undone',
      confirm: 'Delete for good',
      run: async () => {
        await this.api.remove('groups', group.id);
        this.search.notice.set(`${group.name} was deleted.`);
        await this.router.navigateByUrl('/admin/people');
      },
    });
  }

  private async changed(request: Promise<unknown>) {
    try {
      await request;
    } finally {
      this.group.reload();
    }
  }
}
