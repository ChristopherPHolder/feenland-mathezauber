import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { GrownUpApi, type KidWithPattern, type NewKid } from '../../core/accounts/grown-up-api';
import { loadable } from '../../shared/loadable';
import { accountTranslator, errorMessage } from './account-text';
import { FreshPatterns } from './fresh-patterns';
import { emptyKidForm, KidFields, kidSchema, type KidForm, toKidFields } from './kid-fields';

/** The Worker takes this many kids per call, and names up to this many characters. */
export const MAX_KIDS_PER_CALL = 40;
export const MAX_NAME_LENGTH = 30;

/** A pasted class list: one name per line or between commas, blanks dropped. */
export function parseNameList(text: string): string[] {
  return text
    .split(/[\n,;]+/)
    .map((name) => name.trim().replace(/\s+/g, ' '))
    .filter((name) => name.length > 0);
}

type ListProblem =
  | { key: 'listEmpty' }
  | { key: 'listTooMany'; count: number }
  | { key: 'listTooLong'; names: string };

export function listProblem(names: readonly string[]): ListProblem | null {
  if (names.length === 0) return { key: 'listEmpty' };
  if (names.length > MAX_KIDS_PER_CALL) return { key: 'listTooMany', count: names.length };
  const long = names.filter((name) => [...name].length > MAX_NAME_LENGTH);
  return long.length ? { key: 'listTooLong', names: long.join(', ') } : null;
}

/**
 * Adding kids to a family or a classroom: one at a time with the optional details, or, for a
 * classroom, a whole pasted list of first names. The server answers with each kid's username
 * and pattern lock, which go straight to the login cards.
 */
@Component({
  selector: 'app-add-kids',
  imports: [FormField, FormRoot, KidFields],
  template: `<h1>{{ t('addKidsTitle', { group: group.value()?.name ?? '' }) }}</h1>
    @if (failure(); as failure) {
      <p class="alert" role="alert">{{ t(failure) }}</p>
    }
    @if (group.value()?.kind === 'classroom') {
      <form class="panel" [formRoot]="list" aria-labelledby="list-title">
        <h2 id="list-title">{{ t('listTitle') }}</h2>
        <div class="field">
          <label for="kid-list">{{ t('listLabel') }}</label>
          <textarea
            id="kid-list"
            autocomplete="off"
            spellcheck="false"
            [formField]="list.names"
            [attr.aria-invalid]="listError() ? 'true' : null"
            aria-describedby="kid-list-help"
          ></textarea>
          <p [class]="listError() ? 'error' : 'help'" id="kid-list-help">
            {{ listError() ?? t('listHelp', { n: maxKids }) }}
          </p>
        </div>
        <div class="field short">
          <label for="list-year"
            >{{ t('classYearLabel') }} <span class="optional">{{ t('optional') }}</span></label
          >
          <select id="list-year" [formField]="list.classYear">
            <option value="">{{ t('notSet') }}</option>
            @for (year of years; track year) {
              <option [value]="'' + year">{{ t('classYearOption', { n: year }) }}</option>
            }
          </select>
        </div>
        <button
          type="submit"
          class="button primary"
          [attr.aria-disabled]="list().submitting() ? 'true' : null"
        >
          {{ names().length > 1 ? t('addAll') + ' (' + names().length + ')' : t('addAll') }}
        </button>
      </form>
    }
    <form class="panel" [formRoot]="single" aria-labelledby="one-title">
      <h2 id="one-title">{{ t('oneKidTitle') }}</h2>
      <app-kid-fields [fields]="single" idPrefix="new-kid" />
      <button
        type="submit"
        class="button primary"
        [attr.aria-disabled]="single().submitting() ? 'true' : null"
      >
        {{ t('addKid') }}
      </button>
    </form>`,
  styleUrl: './account.css',
  styles: `
    form {
      max-width: 640px;
    }
    .short {
      max-width: 280px;
    }
  `,
})
export class AddKids {
  protected readonly t = accountTranslator();
  private readonly api = inject(GrownUpApi);
  private readonly router = inject(Router);
  private readonly fresh = inject(FreshPatterns);
  protected readonly maxKids = MAX_KIDS_PER_CALL;
  protected readonly years = [1, 2, 3, 4];
  private readonly id = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('group') ?? '')),
    { initialValue: '' },
  );
  protected readonly group = loadable({
    params: () => this.id() || undefined,
    loader: ({ params }) => this.api.group(params),
  });
  protected readonly failure = signal<ReturnType<typeof errorMessage> | null>(null);

  private readonly listModel = signal({ names: '', classYear: '' });
  protected readonly names = computed(() => parseNameList(this.listModel().names));
  private readonly listChecked = signal(false);
  protected readonly listError = computed(() => {
    if (!this.listChecked() && !this.list.names().touched()) return null;
    const problem = listProblem(this.names());
    if (!problem) return null;
    return this.t(problem.key, {
      n: problem.key === 'listTooLong' ? MAX_NAME_LENGTH : MAX_KIDS_PER_CALL,
      count: 'count' in problem ? problem.count : 0,
      names: 'names' in problem ? problem.names : '',
    });
  });
  protected readonly list = form(this.listModel, {
    submission: {
      action: async () => {
        this.listChecked.set(true);
        if (listProblem(this.names())) return undefined;
        const classYear = Number(this.listModel().classYear) || undefined;
        await this.add(this.names().map((name) => ({ name, classYear })));
        return undefined;
      },
    },
  });

  private readonly singleModel = signal<KidForm>(emptyKidForm());
  protected readonly single = form(this.singleModel, kidSchema, {
    submission: {
      action: async () => {
        const { name, age, gender, classYear, birthMonth } = toKidFields(this.singleModel());
        await this.add([
          {
            name,
            ...(age !== null ? { age } : {}),
            ...(gender !== null ? { gender } : {}),
            ...(classYear !== null ? { classYear } : {}),
            ...(birthMonth !== null ? { birthMonth } : {}),
          },
        ]);
        return undefined;
      },
    },
  });

  private async add(kids: readonly NewKid[]) {
    this.failure.set(null);
    let added: KidWithPattern[];
    try {
      added = await this.api.addKids(this.id(), kids);
    } catch (error) {
      this.failure.set(errorMessage(error));
      return;
    }
    for (const kid of added) this.fresh.remember(kid.id, kid.pattern);
    await this.router.navigate(['/account/groups', this.id(), 'cards'], {
      queryParams: { new: added.map((kid) => kid.id).join(',') },
    });
  }
}
