import { Component, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { AdminGroupRef } from '../../core/accounts/admin-people';
import { loadable } from '../../shared/loadable';
import { PeopleApi, peopleError } from './people-api';
import { childCount, kindLabel, names } from './people-text';

const CHOICES = 8;

/** The groups one person is in, taking them out of one, and finding another to put them in. */
@Component({
  selector: 'app-person-groups',
  imports: [RouterLink],
  template: `<section class="card" aria-labelledby="groups-title">
      <h2 id="groups-title">Families and classes</h2>
      <ul class="rows" role="list">
        @for (group of groups(); track group.id) {
          <li>
            <div class="who">
              <a [routerLink]="['/admin/people/groups', group.id]">{{ group.name }}</a>
              <small
                >{{ kind(group.kind) }}
                @if (group.role) {
                  · {{ group.role === 'owner' ? 'owner' : 'co-owner' }}
                }
                @if (group.alone) {
                  · the only grown-up, so can't be taken out
                }
              </small>
            </div>
            @if (!group.alone) {
              <button
                type="button"
                [disabled]="busy()"
                [attr.aria-label]="'Take out ' + name() + ' from ' + group.name"
                (click)="takeOut.emit(group)"
              >
                Take out
              </button>
            }
          </li>
        } @empty {
          <li>In no family or class.</li>
        }
      </ul>
    </section>
    <section class="card" aria-labelledby="add-title">
      <h2 id="add-title">Put {{ name() }} in a family or class</h2>
      <p class="hint">{{ addHint() }}</p>
      <form class="find" (submit)="$event.preventDefault(); asked.set(box.value.trim())">
        <div class="field">
          <label for="group-search">Name of the group, or its grown-up</label>
          <input #box id="group-search" type="search" autocomplete="off" maxlength="100" />
        </div>
        <button type="submit" class="ui-pill">Search</button>
      </form>
      <div role="status">
        @if (found.error(); as error) {
          <p>{{ failure(error) }}</p>
        } @else if (choices(); as list) {
          @if (list.length === 0) {
            <p>No other group found.</p>
          }
        }
      </div>
      @if (choices(); as list) {
        <ul class="rows" role="list">
          @for (group of list; track group.id) {
            <li>
              <div class="who">
                <strong>{{ group.name }}</strong>
                <small>{{ kind(group.kind) }} · {{ count(group.kids) }}</small>
                <small>Run by {{ run(group.grownUps) }}</small>
              </div>
              <button
                type="button"
                class="add"
                [disabled]="busy()"
                [attr.aria-label]="'Put in ' + group.name + ': ' + name()"
                (click)="add.emit(group)"
              >
                Put in
              </button>
            </li>
          }
        </ul>
      }
    </section>`,
  styleUrl: './people.css',
  styles: `
    .find {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-compact);
      align-items: flex-end;
      margin-bottom: var(--space-medium);
    }
    .find .field {
      flex: 1 1 260px;
      max-width: 520px;
    }
    .find .ui-pill {
      min-height: 52px;
      border: 2px solid var(--ink);
    }
  `,
})
export class PersonGroups {
  private readonly api = inject(PeopleApi);
  readonly name = input.required<string>();
  readonly groups =
    input.required<
      readonly (AdminGroupRef & { readonly role?: string; readonly alone?: boolean })[]
    >();
  readonly addHint = input.required<string>();
  readonly busy = input(false);
  readonly takeOut = output<AdminGroupRef>();
  readonly add = output<AdminGroupRef>();

  protected readonly kind = kindLabel;
  protected readonly count = childCount;
  protected readonly run = names;
  protected readonly failure = peopleError;
  protected readonly asked = signal<string | undefined>(undefined);
  protected readonly found = loadable({
    params: () => this.asked(),
    loader: ({ params }) => this.api.directory(params, CHOICES + this.groups().length),
  });
  protected readonly choices = computed(() => {
    const already = new Set(this.groups().map((group) => group.id));
    return this.found
      .value()
      ?.groups.items.filter((group) => !already.has(group.id))
      .slice(0, CHOICES);
  });
}
