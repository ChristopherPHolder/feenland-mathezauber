import { Component, inject, viewChild } from '@angular/core';
import { Loader } from '@feenland/ui';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import type { AdminGroupRef, AdminKid } from '../../core/accounts/admin-people';
import { loadable } from '../../shared/loadable';
import { AdminAsk } from './admin-ask';
import { PeopleApi, peopleError } from './people-api';
import { PeopleSearch } from './people-search';
import { day, many, played } from './people-text';
import { PersonGroups } from './person-groups';

/** One child: their groups, putting them in another, and deleting them. */
@Component({
  selector: 'app-kid-detail',
  imports: [AdminAsk, PersonGroups, RouterLink, Loader],
  template: `<p><a routerLink="/admin/people">All people</a></p>
    @if (kid.value(); as k) {
      <h1>{{ k.name }}</h1>
      <p class="sub">
        Child · {{ k.username }} · added {{ day(k.createdAt) }} · {{ played(k.lastPlayedAt) }} ·
        {{ many(k.rounds, 'round', 'rounds') }} ·
        {{ many(k.devices, 'signed-in device', 'signed-in devices') }}
      </p>
    }
    <app-admin-ask #ask />
    @if (kid.error(); as error) {
      <p role="alert">{{ failure(error) }}</p>
    }
    @if (kid.value(); as k) {
      <app-person-groups
        [name]="k.name"
        [groups]="k.groups"
        [busy]="ask.busy()"
        addHint="Its grown-ups will see this child and their progress."
        (takeOut)="takeOut(k, $event)"
        (add)="add(k, $event)"
      />
      <section class="card" aria-labelledby="delete-title">
        <h2 id="delete-title">Delete this child</h2>
        <p class="hint">
          The profile, all progress and the login card go, in every group and on every device.
        </p>
        <button type="button" class="danger" [disabled]="ask.busy()" (click)="remove(k)">
          Delete {{ k.name }}
        </button>
      </section>
    } @else if (kid.isLoading()) {
      <p class="loading" role="status"><ui-loader />Loading…</p>
    }`,
  styleUrl: './people.css',
})
export class KidDetail {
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
  protected readonly many = many;
  protected readonly played = played;

  protected readonly kid = loadable({
    params: () => this.params().get('id') ?? undefined,
    loader: ({ params }) => this.api.kid(params),
  });

  protected takeOut(kid: AdminKid, group: AdminGroupRef) {
    this.ask().ask({
      heading: `Take ${kid.name} out of ${group.name}?`,
      text:
        kid.groups.length === 1
          ? `${kid.name} keeps their stars and login card, but is in no other group, so no grown-up will see them any more. You find them under “In no group”.`
          : `${kid.name} keeps their stars and login card, and stays in their other groups.`,
      confirm: 'Take out',
      run: () => this.changed(this.api.takeOut(group.id, 'kids', kid.id)),
      done: `${kid.name} is no longer in ${group.name}.`,
    });
  }

  protected add(kid: AdminKid, group: AdminGroupRef) {
    this.ask().ask({
      heading: `Put ${kid.name} in ${group.name}?`,
      text: `The grown-ups of ${group.name} will see ${kid.name} (${kid.username}) and their progress, and can change the profile.`,
      confirm: 'Put in',
      run: () => this.changed(this.api.addToGroup(group.id, 'kids', kid.id)),
      done: `${kid.name} is now in ${group.name}.`,
    });
  }

  protected remove(kid: AdminKid) {
    this.ask().ask({
      heading: `Delete ${kid.name}?`,
      text: `This deletes ${kid.name} (${kid.username}) with all their stars and progress, for every grown-up.`,
      check: 'I understand that this can’t be undone',
      confirm: 'Delete for good',
      run: async () => {
        await this.api.remove('kids', kid.id);
        this.search.notice.set(`${kid.name} was deleted.`);
        await this.router.navigateByUrl('/admin/people');
      },
    });
  }

  private async changed(request: Promise<unknown>) {
    try {
      await request;
    } finally {
      this.kid.reload();
    }
  }
}
