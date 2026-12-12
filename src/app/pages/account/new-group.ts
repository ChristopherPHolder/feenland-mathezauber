import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { form, FormField, FormRoot, maxLength, required } from '@angular/forms/signals';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import type { GroupKind } from '../../core/accounts/accounts-api';
import { GrownUpApi } from '../../core/accounts/grown-up-api';
import { GuestUpgrade } from '../../core/accounts/guest-upgrade';
import { accountTranslator, errorMessage } from './account-text';

/**
 * Making a family (a parent) or a classroom (a teacher), then on to adding its kids, or, when
 * guests already play on this device, to keeping their progress in it.
 */
@Component({
  selector: 'app-new-group',
  imports: [FormField, FormRoot],
  template: `<h1 id="new-title">{{ t('newGroupTitle') }}</h1>
    <form class="panel" [formRoot]="group" aria-labelledby="new-title">
      @if (failure(); as failure) {
        <p class="alert" role="alert">{{ t(failure) }}</p>
      }
      <fieldset class="field kinds">
        <legend>{{ t('kindQuestion') }}</legend>
        @for (kind of kinds; track kind.value) {
          <label class="kind">
            <input
              type="radio"
              name="kind"
              [value]="kind.value"
              [checked]="model().kind === kind.value"
              (change)="pick(kind.value)"
            />
            <span>{{ t(kind.label) }}</span>
          </label>
        }
      </fieldset>
      <div class="field">
        <label for="group-name">{{ t('groupNameLabel') }}</label>
        <input
          id="group-name"
          type="text"
          autocomplete="off"
          [formField]="group.name"
          [attr.aria-invalid]="nameMissing() ? 'true' : null"
          aria-describedby="group-name-help"
        />
        <p [class]="nameMissing() ? 'error' : 'help'" id="group-name-help">
          {{ nameMissing() ? t('groupNameRequired') : t(nameHelp()) }}
        </p>
      </div>
      <button
        type="submit"
        class="button primary"
        [attr.aria-disabled]="group().submitting() ? 'true' : null"
      >
        {{ t('create') }}
      </button>
    </form>`,
  styleUrl: './account.css',
  styles: `
    form {
      max-width: 560px;
    }
    fieldset {
      margin: 0 0 var(--space-roomy);
      padding: 0;
      border: 0;
    }
    legend {
      margin-bottom: 6px;
    }
    .kind {
      display: flex;
      gap: var(--space-compact);
      align-items: center;
      min-height: 52px;
      padding: 8px 14px;
      border: 2px solid var(--parchment-deep);
      border-radius: var(--radius-chip);
      background: var(--paper);
      font-weight: 600;
    }
    .kind + .kind {
      margin-top: var(--space-small);
    }
    .kind:has(input:checked) {
      border-color: var(--pink);
      background: var(--pink-ground);
    }
    .kind input {
      width: 22px;
      height: 22px;
      margin: 0;
      accent-color: var(--pink);
    }
  `,
})
export class NewGroup {
  protected readonly t = accountTranslator();
  private readonly api = inject(GrownUpApi);
  private readonly router = inject(Router);
  private readonly upgrade = inject(GuestUpgrade);
  protected readonly kinds = [
    { value: 'family', label: 'kindFamily' },
    { value: 'classroom', label: 'kindClassroom' },
  ] as const;
  private readonly asked = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(
      map((query): GroupKind => (query.get('kind') === 'classroom' ? 'classroom' : 'family')),
    ),
    { initialValue: 'family' as GroupKind },
  );
  protected readonly model = signal({ kind: this.asked(), name: '' });
  protected readonly failure = signal<ReturnType<typeof errorMessage> | null>(null);
  protected readonly group = form(
    this.model,
    (path) => {
      required(path.name);
      maxLength(path.name, 40);
    },
    {
      submission: {
        action: async () => {
          this.failure.set(null);
          const { kind, name } = this.model();
          try {
            const created = await this.api.createGroup(kind, name.trim());
            // Guests already playing on this device can come along with all their progress.
            if (this.upgrade.ready().length > 0) {
              await this.router.navigate(['/account/keep'], { queryParams: { group: created.id } });
            } else {
              await this.router.navigate(['/account/groups', created.id, 'add']);
            }
          } catch (error) {
            this.failure.set(errorMessage(error));
          }
          return undefined;
        },
      },
    },
  );
  protected readonly nameMissing = computed(
    () => this.group.name().touched() && this.group.name().invalid(),
  );
  protected readonly nameHelp = computed(() =>
    this.model().kind === 'classroom' ? 'groupNameHelpClassroom' : 'groupNameHelpFamily',
  );

  protected pick(kind: GroupKind) {
    this.model.update((model) => ({ ...model, kind }));
  }
}
