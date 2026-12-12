import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { GrownUpApi } from '../../core/accounts/grown-up-api';
import { accountTranslator, errorMessage } from './account-text';

/**
 * An invite link (`/account/invite/<code>`): a second parent or a co-teacher joins the family
 * or classroom as a co-owner, after signing in.
 */
@Component({
  selector: 'app-invite-accept',
  template: `<h1>{{ t('inviteAcceptTitle') }}</h1>
    @if (failure(); as failure) {
      <p class="alert" role="alert">{{ t(failure) }}</p>
    }
    <div class="panel">
      <p>
        {{ t('inviteCode') }}: <strong class="username">{{ code }}</strong>
      </p>
      <button
        type="button"
        class="button primary"
        [attr.aria-disabled]="busy() ? 'true' : null"
        (click)="accept()"
      >
        {{ t('joinButton') }}
      </button>
    </div>`,
  styleUrl: './account.css',
})
export class InviteAccept {
  protected readonly t = accountTranslator();
  private readonly api = inject(GrownUpApi);
  private readonly router = inject(Router);
  protected readonly code = inject(ActivatedRoute).snapshot.paramMap.get('code') ?? '';
  protected readonly busy = signal(false);
  protected readonly failure = signal<ReturnType<typeof errorMessage> | null>(null);

  protected async accept() {
    if (this.busy()) return;
    this.busy.set(true);
    this.failure.set(null);
    try {
      const group = await this.api.acceptInvite(this.code);
      await this.router.navigate(['/account/groups', group.id]);
    } catch (error) {
      this.failure.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
