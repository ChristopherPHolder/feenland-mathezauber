import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  MAX_PEOPLE_ROWS,
  PEOPLE_PAGE,
  type AdminDirectory,
} from '../../core/accounts/admin-people';
import { loadable } from '../../shared/loadable';
import { PeopleApi, peopleError } from './people-api';
import { PeopleSearch, type PeopleTab } from './people-search';
import { childCount, day, groupNames, kindLabel, names, played } from './people-text';

interface Row {
  readonly id: string;
  readonly link: string[];
  readonly name: string;
  readonly details: readonly string[];
}

const TABS: readonly { readonly id: PeopleTab; readonly label: string; readonly hint: string }[] = [
  {
    id: 'groups',
    label: 'Families and classes',
    hint: 'Open one to see who is in it, or to take somebody out.',
  },
  { id: 'grownUps', label: 'Grown-ups', hint: 'Everyone with an email account.' },
  {
    id: 'kids',
    label: 'Children',
    hint: 'Every child a grown-up has added. Guests are never here.',
  },
  {
    id: 'loose',
    label: 'In no group',
    hint: 'Children no grown-up can reach any more. Put them back in a family or class, or delete them.',
  },
];

/** Wait this long after the last key before asking the server. */
const TYPING_MS = 250;

function rowsOf(directory: AdminDirectory, tab: PeopleTab): Row[] {
  switch (tab) {
    case 'groups':
      return directory.groups.items.map((group) => ({
        id: group.id,
        link: ['/admin/people/groups', group.id],
        name: group.name,
        details: [
          `${kindLabel(group.kind)} · ${childCount(group.kids)} · since ${day(group.createdAt)}`,
          `Run by ${names(group.grownUps)}`,
        ],
      }));
    case 'grownUps':
      return directory.grownUps.items.map((user) => ({
        id: user.id,
        link: ['/admin/people/grown-ups', user.id],
        name: user.name,
        details: [user.email, `${groupNames(user.groups)} · joined ${day(user.createdAt)}`],
      }));
    default:
      return directory[tab].items.map((kid) => ({
        id: kid.id,
        link: ['/admin/people/kids', kid.id],
        name: kid.name,
        details: [`${kid.username} · ${played(kid.lastPlayedAt)}`, groupNames(kid.groups)],
      }));
  }
}

/** Everyone with an account, every child and every group, to search and open. */
@Component({
  selector: 'app-people-list',
  imports: [RouterLink],
  template: `<h1>People</h1>
    <p class="sub">Accounts, families and classrooms: who is where, and what to tidy up.</p>
    @if (notice) {
      <p #told class="told" role="status" tabindex="-1">{{ notice }}</p>
    }
    <div class="field">
      <label for="people-search">Search by name, email or username</label>
      <input
        #box
        id="people-search"
        type="search"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        maxlength="100"
        [value]="search.text()"
        (input)="type(box.value)"
      />
    </div>
    <fieldset class="tabs">
      <legend class="sr-only">Show</legend>
      @for (tab of tabs; track tab.id) {
        <label [class.is-on]="search.tab() === tab.id">
          <input
            type="radio"
            name="people-tab"
            [value]="tab.id"
            [checked]="search.tab() === tab.id"
            (change)="choose(tab.id)"
          />
          {{ tab.label }}
          @if (found.value(); as directory) {
            <span class="count">{{ directory[tab.id].total }}</span>
          }
        </label>
      }
    </fieldset>
    <section class="card" aria-labelledby="list-title" [attr.aria-busy]="found.isLoading()">
      <h2 id="list-title">{{ current().label }}</h2>
      <p class="hint">{{ current().hint }}</p>
      <p class="sr-only" role="status">{{ spoken() }}</p>
      @if (found.error(); as error) {
        <p class="failed" role="alert">{{ failure(error) }}</p>
        <button type="button" class="ui-pill" (click)="found.reload()">Try again</button>
      }
      @if (found.value()) {
        <ul class="rows" role="list">
          @for (row of rows(); track row.id) {
            <li>
              <div class="who">
                <a [routerLink]="row.link">{{ row.name }}</a>
                @for (detail of row.details; track $index) {
                  <small>{{ detail }}</small>
                }
              </div>
            </li>
          } @empty {
            <li class="none">
              {{ asked() ? 'Nothing found for “' + asked() + '”.' : 'Nobody here.' }}
            </li>
          }
        </ul>
        @if (more()) {
          <button type="button" class="ui-pill" [disabled]="found.isLoading()" (click)="showMore()">
            Show more ({{ rows().length }} of {{ total() }})
          </button>
        }
      } @else if (found.isLoading()) {
        <p class="hint">Loading…</p>
      }
    </section>`,
  styleUrl: './people.css',
  styles: `
    .tabs {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-small);
      margin: var(--space-medium) 0;
      padding: 0;
      border: 0;
    }
    .tabs label {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 46px;
      padding: 0 16px;
      border-radius: var(--radius-button);
      background: var(--paper);
      color: var(--ink);
      font-size: 15px;
      font-weight: 600;
      box-shadow: var(--shadow-rest);
      cursor: pointer;
    }
    .tabs label.is-on {
      background: var(--ink);
      color: var(--paper);
    }
    .tabs input {
      position: absolute;
      inset: 0;
      margin: 0;
      opacity: 0;
      cursor: pointer;
    }
    .tabs label:has(input:focus-visible) {
      outline: 3px solid var(--focus);
      outline-offset: 2px;
    }
    .count {
      font-variant-numeric: tabular-nums;
      font-weight: 400;
    }
    .none {
      color: var(--muted);
    }
    .failed {
      color: var(--pink-deep);
      font-weight: 600;
    }
    .told {
      margin: 0 0 var(--space-medium);
      padding: 12px 16px;
      border-radius: var(--radius-chip);
      background: var(--success-tint);
      color: var(--success-strong);
      font-weight: 600;
    }
  `,
})
export class PeopleList {
  private readonly api = inject(PeopleApi);
  protected readonly search = inject(PeopleSearch);
  protected readonly tabs = TABS;
  protected readonly failure = peopleError;
  /** What a page before this one deleted; told once. */
  protected readonly notice = this.search.notice();
  private readonly told = viewChild<ElementRef<HTMLElement>>('told');

  protected readonly asked = signal(this.search.text().trim());
  private readonly limit = signal(PEOPLE_PAGE);
  protected readonly found = loadable({
    params: () => ({ q: this.asked(), limit: this.limit() }),
    loader: ({ params }) => this.api.directory(params.q, params.limit),
  });

  protected readonly current = computed(
    () => TABS.find((tab) => tab.id === this.search.tab()) ?? TABS[0],
  );
  protected readonly rows = computed(() => {
    const directory = this.found.value();
    return directory ? rowsOf(directory, this.search.tab()) : [];
  });
  protected readonly total = computed(() => this.found.value()?.[this.search.tab()].total ?? 0);
  protected readonly more = computed(
    () => this.total() > this.rows().length && this.rows().length < MAX_PEOPLE_ROWS,
  );
  protected readonly spoken = computed(() =>
    this.found.value() ? `${this.current().label}: ${this.total()} found` : '',
  );
  private typing: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.search.notice.set('');
    if (this.notice) afterNextRender(() => this.told()?.nativeElement.focus());
    inject(DestroyRef).onDestroy(() => clearTimeout(this.typing));
  }

  protected type(text: string) {
    this.search.text.set(text);
    clearTimeout(this.typing);
    this.typing = setTimeout(() => {
      this.limit.set(PEOPLE_PAGE);
      this.asked.set(text.trim());
    }, TYPING_MS);
  }

  protected choose(tab: PeopleTab) {
    this.search.tab.set(tab);
  }

  protected showMore() {
    this.limit.update((limit) => Math.min(limit * 2, MAX_PEOPLE_ROWS));
  }
}
